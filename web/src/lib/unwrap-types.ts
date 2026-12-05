/**
 * Program IDL in camelCase format in order to be used in JS/TS.
 *
 * Note that this is only a type helper and is not the actual IDL. The original
 * IDL can be found at `target/idl/unwrap.json`.
 */
export type Unwrap = {
  "address": "8oBtFSjfmns3RFB1enQwSxCGAectyfEzLQj41Nmwi8nM",
  "metadata": {
    "name": "unwrap",
    "version": "0.1.0",
    "spec": "0.1.0",
    "description": "Created with Anchor"
  },
  "instructions": [
    {
      "name": "claim",
      "docs": [
        "Release the gift to `recipient`. Signed by the gift link's key; the",
        "fee payer (Unwrap's relayer) covers fees and the recipient's token",
        "account rent, so the recipient needs no SOL."
      ],
      "discriminator": [
        62,
        198,
        214,
        193,
        213,
        159,
        108,
        210
      ],
      "accounts": [
        {
          "name": "feePayer",
          "docs": [
            "Unwrap's relayer: pays the fee and the recipient's token account rent."
          ],
          "writable": true,
          "signer": true
        },
        {
          "name": "claimAuthority",
          "docs": [
            "The key held in the gift link."
          ],
          "signer": true
        },
        {
          "name": "gift",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  103,
                  105,
                  102,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "gift.giftId",
                "account": "gift"
              }
            ]
          }
        },
        {
          "name": "mint",
          "relations": [
            "gift"
          ]
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "gift"
              }
            ]
          }
        },
        {
          "name": "recipient"
        },
        {
          "name": "recipientToken",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "recipient"
              },
              {
                "kind": "const",
                "value": [
                  6,
                  221,
                  246,
                  225,
                  215,
                  101,
                  161,
                  147,
                  217,
                  203,
                  225,
                  70,
                  206,
                  235,
                  121,
                  172,
                  28,
                  180,
                  133,
                  237,
                  95,
                  91,
                  55,
                  145,
                  58,
                  140,
                  245,
                  133,
                  126,
                  255,
                  0,
                  169
                ]
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "sender",
          "writable": true
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "associatedTokenProgram",
          "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": []
    },
    {
      "name": "createGift",
      "docs": [
        "Lock `amount` of `mint` from the sender into a new gift."
      ],
      "discriminator": [
        72,
        252,
        112,
        45,
        15,
        71,
        104,
        225
      ],
      "accounts": [
        {
          "name": "sender",
          "writable": true,
          "signer": true
        },
        {
          "name": "mint"
        },
        {
          "name": "senderToken",
          "writable": true
        },
        {
          "name": "gift",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  103,
                  105,
                  102,
                  116
                ]
              },
              {
                "kind": "arg",
                "path": "giftId"
              }
            ]
          }
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "gift"
              }
            ]
          }
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "giftId",
          "type": {
            "array": [
              "u8",
              16
            ]
          }
        },
        {
          "name": "amount",
          "type": "u64"
        },
        {
          "name": "unlockTs",
          "type": "i64"
        },
        {
          "name": "claimKey",
          "type": "pubkey"
        },
        {
          "name": "usdCentsAtSend",
          "type": "u64"
        }
      ]
    },
    {
      "name": "reclaim",
      "docs": [
        "Return an unclaimed gift to its sender, 90 days after it opened."
      ],
      "discriminator": [
        44,
        177,
        236,
        249,
        145,
        109,
        163,
        186
      ],
      "accounts": [
        {
          "name": "sender",
          "writable": true,
          "signer": true,
          "relations": [
            "gift"
          ]
        },
        {
          "name": "gift",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  103,
                  105,
                  102,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "gift.giftId",
                "account": "gift"
              }
            ]
          }
        },
        {
          "name": "mint",
          "relations": [
            "gift"
          ]
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "gift"
              }
            ]
          }
        },
        {
          "name": "senderToken",
          "writable": true
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        }
      ],
      "args": []
    }
  ],
  "accounts": [
    {
      "name": "gift",
      "discriminator": [
        228,
        29,
        11,
        4,
        86,
        244,
        244,
        33
      ]
    }
  ],
  "events": [
    {
      "name": "giftClaimed",
      "discriminator": [
        70,
        176,
        25,
        29,
        237,
        141,
        185,
        163
      ]
    },
    {
      "name": "giftCreated",
      "discriminator": [
        149,
        59,
        123,
        115,
        215,
        127,
        14,
        194
      ]
    }
  ],
  "errors": [
    {
      "code": 6000,
      "name": "zeroAmount",
      "msg": "Gift amount must be more than zero"
    },
    {
      "code": 6001,
      "name": "lockTooLong",
      "msg": "A gift can be locked for at most 5 years"
    },
    {
      "code": 6002,
      "name": "notOpenYet",
      "msg": "This gift has not opened yet"
    },
    {
      "code": 6003,
      "name": "alreadySettled",
      "msg": "This gift has already been claimed or returned"
    },
    {
      "code": 6004,
      "name": "wrongClaimKey",
      "msg": "This link's key does not match the gift"
    },
    {
      "code": 6005,
      "name": "wrongSender",
      "msg": "Account is not the gift's sender"
    },
    {
      "code": 6006,
      "name": "reclaimTooEarly",
      "msg": "The sender can reclaim only 90 days after the gift opened"
    }
  ],
  "types": [
    {
      "name": "gift",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "giftId",
            "type": {
              "array": [
                "u8",
                16
              ]
            }
          },
          {
            "name": "sender",
            "type": "pubkey"
          },
          {
            "name": "claimKey",
            "type": "pubkey"
          },
          {
            "name": "mint",
            "type": "pubkey"
          },
          {
            "name": "recipient",
            "type": "pubkey"
          },
          {
            "name": "amount",
            "type": "u64"
          },
          {
            "name": "unlockTs",
            "type": "i64"
          },
          {
            "name": "createdTs",
            "type": "i64"
          },
          {
            "name": "usdCentsAtSend",
            "docs": [
              "Value of the gift in US cents when it was sent, from Coingecko."
            ],
            "type": "u64"
          },
          {
            "name": "settledTs",
            "type": "i64"
          },
          {
            "name": "status",
            "type": "u8"
          },
          {
            "name": "bump",
            "type": "u8"
          },
          {
            "name": "vaultBump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "giftClaimed",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "gift",
            "type": "pubkey"
          },
          {
            "name": "recipient",
            "type": "pubkey"
          },
          {
            "name": "amount",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "giftCreated",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "gift",
            "type": "pubkey"
          },
          {
            "name": "sender",
            "type": "pubkey"
          },
          {
            "name": "mint",
            "type": "pubkey"
          },
          {
            "name": "amount",
            "type": "u64"
          },
          {
            "name": "unlockTs",
            "type": "i64"
          }
        ]
      }
    }
  ]
};
