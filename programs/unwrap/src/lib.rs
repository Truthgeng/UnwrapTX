//! Unwrap: a time-locked gift escrow on Solana.
//!
//! A sender locks a token in a vault owned by a Gift PDA. The gift opens at
//! `unlock_ts`. Whoever holds the gift link (the secret key behind
//! `claim_key`) can then claim it to any wallet. If nobody claims it, the
//! sender can take it back 90 days after it opened.

use anchor_lang::prelude::*;
use anchor_spl::associated_token::AssociatedToken;
use anchor_spl::token::{self, CloseAccount, Mint, Token, TokenAccount, Transfer};

declare_id!("GSCMLr5QB7cCNiUHdyTp2wTBrfpSNmPFDgWPshoiD6fh");

/// How long after the open time the sender must wait before reclaiming an
/// unclaimed gift.
pub const RECLAIM_DELAY_SECS: i64 = 90 * 24 * 60 * 60;

/// Furthest ahead a gift may be locked (5 years).
pub const MAX_LOCK_SECS: i64 = 5 * 365 * 24 * 60 * 60;

pub const GIFT_SEED: &[u8] = b"gift";
pub const VAULT_SEED: &[u8] = b"vault";

#[program]
pub mod unwrap {
    use super::*;

    /// Lock `amount` of `mint` from the sender into a new gift.
    pub fn create_gift(
        ctx: Context<CreateGift>,
        gift_id: [u8; 16],
        amount: u64,
        unlock_ts: i64,
        claim_key: Pubkey,
        usd_cents_at_send: u64,
    ) -> Result<()> {
        require!(amount > 0, UnwrapError::ZeroAmount);
        let now = Clock::get()?.unix_timestamp;
        require!(unlock_ts <= now + MAX_LOCK_SECS, UnwrapError::LockTooLong);

        token::transfer(
            CpiContext::new(
                ctx.accounts.token_program.key(),
                Transfer {
                    from: ctx.accounts.sender_token.to_account_info(),
                    to: ctx.accounts.vault.to_account_info(),
                    authority: ctx.accounts.sender.to_account_info(),
                },
            ),
            amount,
        )?;

        let gift = &mut ctx.accounts.gift;
        gift.gift_id = gift_id;
        gift.sender = ctx.accounts.sender.key();
        gift.claim_key = claim_key;
        gift.mint = ctx.accounts.mint.key();
        gift.recipient = Pubkey::default();
        gift.amount = amount;
        gift.unlock_ts = unlock_ts;
        gift.created_ts = now;
        gift.usd_cents_at_send = usd_cents_at_send;
        gift.settled_ts = 0;
        gift.status = GiftStatus::Locked as u8;
        gift.bump = ctx.bumps.gift;
        gift.vault_bump = ctx.bumps.vault;

        emit!(GiftCreated {
            gift: gift.key(),
            sender: gift.sender,
            mint: gift.mint,
            amount,
            unlock_ts,
        });
        Ok(())
    }

    /// Release the gift to `recipient`. Signed by the gift link's key; the
    /// fee payer (Unwrap's relayer) covers fees and the recipient's token
    /// account rent, so the recipient needs no SOL.
    pub fn claim(ctx: Context<Claim>) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let gift = &ctx.accounts.gift;
        require!(
            gift.status == GiftStatus::Locked as u8,
            UnwrapError::AlreadySettled
        );
        require!(now >= gift.unlock_ts, UnwrapError::NotOpenYet);

        let amount = gift.amount;
        release_vault(
            &ctx.accounts.gift,
            &ctx.accounts.vault,
            &ctx.accounts.recipient_token,
            &ctx.accounts.sender.to_account_info(),
            &ctx.accounts.token_program,
            amount,
        )?;

        let gift = &mut ctx.accounts.gift;
        gift.recipient = ctx.accounts.recipient.key();
        gift.settled_ts = now;
        gift.status = GiftStatus::Claimed as u8;

        emit!(GiftClaimed {
            gift: gift.key(),
            recipient: gift.recipient,
            amount,
        });
        Ok(())
    }

    /// Return an unclaimed gift to its sender, 90 days after it opened.
    pub fn reclaim(ctx: Context<Reclaim>) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let gift = &ctx.accounts.gift;
        require!(
            gift.status == GiftStatus::Locked as u8,
            UnwrapError::AlreadySettled
        );
        require!(
            now >= gift.unlock_ts.saturating_add(RECLAIM_DELAY_SECS),
            UnwrapError::ReclaimTooEarly
        );

        let amount = gift.amount;
        release_vault(
            &ctx.accounts.gift,
            &ctx.accounts.vault,
            &ctx.accounts.sender_token,
            &ctx.accounts.sender.to_account_info(),
            &ctx.accounts.token_program,
            amount,
        )?;

        let gift = &mut ctx.accounts.gift;
        gift.settled_ts = now;
        gift.status = GiftStatus::Reclaimed as u8;
        Ok(())
    }
}

/// Move everything from the vault to `to`, then close the vault and return
/// its rent to the sender.
fn release_vault<'info>(
    gift: &Account<'info, Gift>,
    vault: &Account<'info, TokenAccount>,
    to: &Account<'info, TokenAccount>,
    sender: &AccountInfo<'info>,
    token_program: &Program<'info, Token>,
    amount: u64,
) -> Result<()> {
    let seeds: &[&[u8]] = &[GIFT_SEED, gift.gift_id.as_ref(), &[gift.bump]];
    let signer = &[seeds];

    token::transfer(
        CpiContext::new_with_signer(
            token_program.key(),
            Transfer {
                from: vault.to_account_info(),
                to: to.to_account_info(),
                authority: gift.to_account_info(),
            },
            signer,
        ),
        amount,
    )?;

    token::close_account(CpiContext::new_with_signer(
        token_program.key(),
        CloseAccount {
            account: vault.to_account_info(),
            destination: sender.clone(),
            authority: gift.to_account_info(),
        },
        signer,
    ))
}

#[derive(Accounts)]
#[instruction(gift_id: [u8; 16])]
pub struct CreateGift<'info> {
    #[account(mut)]
    pub sender: Signer<'info>,

    pub mint: Account<'info, Mint>,

    #[account(
        mut,
        token::mint = mint,
        token::authority = sender,
    )]
    pub sender_token: Account<'info, TokenAccount>,

    #[account(
        init,
        payer = sender,
        space = 8 + Gift::INIT_SPACE,
        seeds = [GIFT_SEED, gift_id.as_ref()],
        bump,
    )]
    pub gift: Account<'info, Gift>,

    #[account(
        init,
        payer = sender,
        token::mint = mint,
        token::authority = gift,
        seeds = [VAULT_SEED, gift.key().as_ref()],
        bump,
    )]
    pub vault: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Claim<'info> {
    /// Unwrap's relayer: pays the fee and the recipient's token account rent.
    #[account(mut)]
    pub fee_payer: Signer<'info>,

    /// The key held in the gift link.
    pub claim_authority: Signer<'info>,

    #[account(
        mut,
        seeds = [GIFT_SEED, gift.gift_id.as_ref()],
        bump = gift.bump,
        constraint = gift.claim_key == claim_authority.key() @ UnwrapError::WrongClaimKey,
        has_one = mint,
    )]
    pub gift: Account<'info, Gift>,

    pub mint: Account<'info, Mint>,

    #[account(
        mut,
        seeds = [VAULT_SEED, gift.key().as_ref()],
        bump = gift.vault_bump,
    )]
    pub vault: Account<'info, TokenAccount>,

    /// CHECK: any wallet the gift holder chooses to receive into.
    pub recipient: UncheckedAccount<'info>,

    #[account(
        init_if_needed,
        payer = fee_payer,
        associated_token::mint = mint,
        associated_token::authority = recipient,
    )]
    pub recipient_token: Account<'info, TokenAccount>,

    /// CHECK: receives the vault's rent back; must be the gift's sender.
    #[account(mut, address = gift.sender @ UnwrapError::WrongSender)]
    pub sender: UncheckedAccount<'info>,

    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Reclaim<'info> {
    #[account(mut)]
    pub sender: Signer<'info>,

    #[account(
        mut,
        seeds = [GIFT_SEED, gift.gift_id.as_ref()],
        bump = gift.bump,
        has_one = sender @ UnwrapError::WrongSender,
        has_one = mint,
    )]
    pub gift: Account<'info, Gift>,

    pub mint: Account<'info, Mint>,

    #[account(
        mut,
        seeds = [VAULT_SEED, gift.key().as_ref()],
        bump = gift.vault_bump,
    )]
    pub vault: Account<'info, TokenAccount>,

    #[account(
        mut,
        token::mint = mint,
        token::authority = sender,
    )]
    pub sender_token: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
}

#[account]
#[derive(InitSpace)]
pub struct Gift {
    pub gift_id: [u8; 16],
    pub sender: Pubkey,
    pub claim_key: Pubkey,
    pub mint: Pubkey,
    pub recipient: Pubkey,
    pub amount: u64,
    pub unlock_ts: i64,
    pub created_ts: i64,
    /// Value of the gift in US cents when it was sent, from Coingecko.
    pub usd_cents_at_send: u64,
    pub settled_ts: i64,
    pub status: u8,
    pub bump: u8,
    pub vault_bump: u8,
}

#[repr(u8)]
pub enum GiftStatus {
    Locked = 0,
    Claimed = 1,
    Reclaimed = 2,
}

#[event]
pub struct GiftCreated {
    pub gift: Pubkey,
    pub sender: Pubkey,
    pub mint: Pubkey,
    pub amount: u64,
    pub unlock_ts: i64,
}

#[event]
pub struct GiftClaimed {
    pub gift: Pubkey,
    pub recipient: Pubkey,
    pub amount: u64,
}

#[error_code]
pub enum UnwrapError {
    #[msg("Gift amount must be more than zero")]
    ZeroAmount,
    #[msg("A gift can be locked for at most 5 years")]
    LockTooLong,
    #[msg("This gift has not opened yet")]
    NotOpenYet,
    #[msg("This gift has already been claimed or returned")]
    AlreadySettled,
    #[msg("This link's key does not match the gift")]
    WrongClaimKey,
    #[msg("Account is not the gift's sender")]
    WrongSender,
    #[msg("The sender can reclaim only 90 days after the gift opened")]
    ReclaimTooEarly,
}
