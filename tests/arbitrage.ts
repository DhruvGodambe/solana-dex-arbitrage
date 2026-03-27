
// Arbitrage function
// inputs
// 0. owner
// 1. input Dex - raydium or meteora
// 2. input token, input token program
// 3. output token, output token program
// 4. amount in
// 5. raydium pool address -> pool_state
// 6. meteora pool address -> dlmm_pool
// 7. raydium program addresses -> cp_swap_program, auth, observation_state, 
// 8. meteora program addresses -> dlmm_program, event_authority, bin_array, bin_array_extension

import * as anchor from "@coral-xyz/anchor";
import { Program, BN } from "@coral-xyz/anchor";
import { SolanaArbitrageDev } from "../target/types/solana_arbitrage_dev";
import { setupSwapTest, swap_base_input, swap_base_output } from "./utils";
import { getAccount, getAssociatedTokenAddress, getAssociatedTokenAddressSync } from "@solana/spl-token";
import { configAddress, cpSwapProgram, createPoolFeeReceive } from "./config";
import { ComputeBudgetProgram, PublicKey, Transaction } from "@solana/web3.js";
import { A } from "@raydium-io/raydium-sdk-v2/lib/raydium-e56ea5c2";
import DLMM, { deriveEventAuthority } from "@meteora-ag/dlmm";

import {
  getAuthAddress,
  getPoolAddress,
  getPoolLpMintAddress,
  getPoolVaultAddress,
  createTokenMintAndAssociatedTokenAccount,
  getOrcleAccountAddress,
} from "./utils/index";

describe("Arbitrage Swap test", async () => {
  anchor.setProvider(anchor.AnchorProvider.env());
  const owner = anchor.Wallet.local().payer;
  console.log("owner: ", owner.publicKey.toString());
//   const provider = await anchor.getProvider();
//   console.log("provider: ", provider);

  const program = anchor.workspace.SolanaArbitrageDev as Program<SolanaArbitrageDev>;
  // const program = new anchor.Program()

  const confirmOptions = {
    skipPreflight: true,
  };

  it("arbitrage 1", async () => {

    let amount_in = new BN(5000000000);
    let amount_out = new BN(100000000);
    
    //Raydium Accounts
    const raydiumInputToken = new PublicKey("EzKDqTpdCo1jxXVT9yYxwnuG5BqEXLFPWhFoFBamsbxj");
    const raydiumInputTokenProgram = new PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA");
    // const inputToken = cpSwapPoolState.token0Mint;
    // const inputTokenProgram = cpSwapPoolState.token0Program;
    
    const raydiumOutputToken = new PublicKey("So11111111111111111111111111111111111111112");
    const raydiumOutputTokenProgram = new PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA");


    const [auth] = await getAuthAddress(cpSwapProgram);
      const [poolAddress] = await getPoolAddress(
        configAddress,
        raydiumOutputToken,
        raydiumInputToken,
        cpSwapProgram
      );
      console.log("poolAddress: ", poolAddress.toString());
    
      const [inputVault] = await getPoolVaultAddress(
        poolAddress,
        raydiumInputToken,
        cpSwapProgram
      );
      const [outputVault] = await getPoolVaultAddress(
        poolAddress,
        raydiumOutputToken,
        cpSwapProgram
      );
    
      const inputTokenAccount = getAssociatedTokenAddressSync(
        raydiumInputToken,
        owner.publicKey,
        false,
        raydiumInputTokenProgram
      );
      const outputTokenAccount = getAssociatedTokenAddressSync(
        raydiumOutputToken,
        owner.publicKey,
        false,
        raydiumOutputTokenProgram
      );
      const [observationAddress] = await getOrcleAccountAddress(
        poolAddress,
        cpSwapProgram
      );




    // Meteora DLMM Pool
    const POOL_ADDRESS = new PublicKey("F6YoA7Vsso4XLNTDbvWVc7fnjFvMPorj9BDEkDnV9bQ9");
    
    const dlmmPool = await DLMM.create(anchor.getProvider().connection, POOL_ADDRESS);

    const eventAuthority = new PublicKey("D1ZN9Wj1fRSUQfCjhvnu1hqDMT7hzjzBBpi12nVniYD6")
    const dlmmProgram = new PublicKey("LBUZKhRxPF3XUpBCjp4YzTKgLccjZhTSDM9YuVaPwxo");

    const swapYtoX = true;
    const binArrays = await dlmmPool.getBinArrayForSwap(swapYtoX);
    const swapQuote = await dlmmPool.swapQuote(amount_in, swapYtoX, new BN(5), binArrays)

    console.log("swapQuote : ", swapQuote);

    try {
        const accounts = {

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

        console.log("accounts: ", accounts);

        const tx = await program.methods
        .arbitrage(amount_in, amount_out, false)
        .accounts(accounts)
        .remainingAccounts(swapQuote.binArraysPubkey.map((binArray) => {
            return {
                pubkey: binArray,
                isWritable: true,
                isSigner: false,
            }
        }))
        .rpc();
    
    
        console.log("tx: ", tx);
    } catch (error) {
        console.error("Error: ", error);
    }

    // const baseInTx = await swap_base_input(
    //   program,
    //   owner,
    //   configAddress,
    //   inputToken,
    //   inputTokenProgram,
    //   token1Mint,
    //   token1Program,
    //   amount_in,
    //   new BN(0),
    // );
    // console.log("baseInputTx:", baseInTx);
  }).addListener("error", (err) => {
    console.error("Error: ", err);
  });
});