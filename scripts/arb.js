import 'dotenv/config';
import * as anchor from '@coral-xyz/anchor';
import pkg from '@coral-xyz/anchor';
const { BN } = pkg;
import {
  getAccount,
  getAssociatedTokenAddress,
  getAssociatedTokenAddressSync,
} from '@solana/spl-token';

import {
  configAddress,
  cpSwapProgram,
  createPoolFeeReceive,
} from './constants.js';          // ← changed .ts → .js
import {
  getAuthAddress,
  getPoolAddress,
  getPoolLpMintAddress,
  getPoolVaultAddress,
  createTokenMintAndAssociatedTokenAccount,
  getOrcleAccountAddress,
} from './utils/index.js';        // ← changed .ts → .js

import { ComputeBudgetProgram, PublicKey, Transaction } from '@solana/web3.js';
import DLMM from '@meteora-ag/dlmm';

import { owner, connection } from './config.js'; // Anchor wallet owner
import SolanaArbitrageDev from '../target/idl/solana_arbitrage_dev.json'; // Anchor program IDL

// const SolanaArbitrageDev = await import('../target/idl/solana_arbitrage_dev.json', {
//   assert: { type: 'json' }
// });
// -----------------------------------------------------------------------------
// Main arbitrage routine
// -----------------------------------------------------------------------------
const arb = async () => {
  // ---------------------------------------------------------------------------
  // 1. ENV / CONSTANTS
  // ---------------------------------------------------------------------------
  // const owner = anchor.Wallet.local().payer;

  const amountIn  = new BN(10_000_000);  // 0.01 SOL (lamports)
  const amountOut = new BN(1_000_000);   // min expected out

  // Anchor program (no TypeScript cast needed)
  // const program = anchor.workspace.SolanaArbitrageDev;
  const program = new anchor.Program(SolanaArbitrageDev, connection);

  // ---------------------------------------------------------------------------
  // 2. Raydium pool addresses
  // ---------------------------------------------------------------------------
  const raydiumOutputToken        = new PublicKey('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'); // USDC
  const raydiumOutputTokenProgram = new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA');

  const raydiumInputToken         = new PublicKey('So11111111111111111111111111111111111111112'); // SOL
  const raydiumInputTokenProgram  = new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA');

  // Derive Raydium pool‑specific PDAs & vaults
  const [auth]          = await getAuthAddress(cpSwapProgram);
  const [poolAddress]   = await getPoolAddress(
    configAddress,
    raydiumInputToken,
    raydiumOutputToken,
    cpSwapProgram,
  );
  const [inputVault]    = await getPoolVaultAddress(poolAddress, raydiumInputToken,  cpSwapProgram);
  const [outputVault]   = await getPoolVaultAddress(poolAddress, raydiumOutputToken, cpSwapProgram);
  const [observationAddress] = await getOrcleAccountAddress(poolAddress, cpSwapProgram);

  // User token accounts
  const inputTokenAccount  = getAssociatedTokenAddressSync(
    raydiumInputToken,
    owner.publicKey,
    false,
    raydiumInputTokenProgram,
  );
  const outputTokenAccount = getAssociatedTokenAddressSync(
    raydiumOutputToken,
    owner.publicKey,
    false,
    raydiumOutputTokenProgram,
  );

  // ---------------------------------------------------------------------------
  // 3. Meteora DLMM pool
  // ---------------------------------------------------------------------------
  const POOL_ADDRESS   = new PublicKey('BGm1tav58oGcsQJehL9WXBFXF7D27vZsKefj4xJKD5Y');
  const eventAuthority = new PublicKey('D1ZN9Wj1fRSUQfCjhvnu1hqDMT7hzjzBBpi12nVniYD6');
  const dlmmProgram    = new PublicKey('LBUZKhRxPF3XUpBCjp4YzTKgLccjZhTSDM9YuVaPwxo');

  const dlmmPool   = await DLMM.default.create(connection, POOL_ADDRESS);
  const swapYtoX   = false;               // USDC → SOL
  const binArrays  = await dlmmPool.getBinArrayForSwap(swapYtoX);
  const swapQuote  = await dlmmPool.swapQuote(amountIn, swapYtoX, new BN(5), binArrays);

  console.log('swapQuote:', swapQuote);

  // ---------------------------------------------------------------------------
  // 4. Build and send arbitrage transaction
  // ---------------------------------------------------------------------------
  try {
    const accounts = {
      // Raydium
      cpSwapProgram: cpSwapProgram,
      payer: owner.publicKey,
      raydiumAuth: auth,
      raydiumAmmConfig: configAddress,
      raydiumPoolState: poolAddress,
      raydiumObservationState: observationAddress,
      raydiumInputTokenAccount: inputTokenAccount,
      raydiumOutputTokenAccount: outputTokenAccount,
      raydiumInputTokenMint: raydiumInputToken,
      raydiumOutputTokenMint: raydiumOutputToken,
      raydiumInputVault: inputVault,
      raydiumOutputVault: outputVault,
      inputTokenAta: inputTokenAccount,
      outputTokenAta: outputTokenAccount,
      raydiumInputTokenProgram: raydiumInputTokenProgram,
      raydiumOutputTokenProgram: raydiumOutputTokenProgram,
      meteoraLbPair: POOL_ADDRESS,
      meteoraBinExtension: dlmmProgram,
      meteoraReserveX: dlmmPool.lbPair.reserveX,
      meteoraReserveY: dlmmPool.lbPair.reserveY,
      userTokenIn: outputTokenAccount,
      userTokenOut: inputTokenAccount,
      meteoraTokenXMint: dlmmPool.lbPair.tokenXMint,
      meteoraTokenYMint: dlmmPool.lbPair.tokenYMint,
      meteoraOracle: dlmmPool.lbPair.oracle,
      meteoraHostFeeIn: dlmmProgram,
      user: owner.publicKey,
      meteoraEventAuthority: eventAuthority,
      meteoraTokenXProgram: raydiumOutputTokenProgram,
      meteoraTokenYProgram: raydiumInputTokenProgram,
      dlmm_program: dlmmProgram,
    };

    console.log('Accounts:', accounts);

    // console.log(program.methods
    //   .arbitrage);
    const tx = await program.methods
      .arbitrage(amountIn, amountOut, false)
      .accounts(accounts)
      .remainingAccounts(
        swapQuote.binArraysPubkey.map((binArray) => ({
          pubkey:     binArray,
          isWritable: true,
          isSigner:   false,
        })),
      )
      .rpc();

    console.log('✅  Arbitrage TX:', tx);
  } catch (error) {
    console.error('⛔️  Arbitrage failed:', error);
  }
};

export default arb;

// Optional: run immediately when this file is executed
arb();
