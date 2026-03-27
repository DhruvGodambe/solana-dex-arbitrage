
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
import { Market } from "@project-serum/serum";

import {
  getAuthAddress,
  getPoolAddress,
  getPoolLpMintAddress,
  getPoolVaultAddress,
  createTokenMintAndAssociatedTokenAccount,
  getOrcleAccountAddress,
} from "./utils/index";

// import { initSdk } from "../scripts/config";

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

    // const raydium = await initSdk();

    let amount_in = new BN(10000000);
    let amount_out = new BN(1000000);
    
    //Raydium Accounts
    const raydiumOutputToken = new PublicKey("So11111111111111111111111111111111111111112");
    const raydiumOutputTokenProgram = new PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA");
    // const inputToken = cpSwapPoolState.token0Mint;
    // const inputTokenProgram = cpSwapPoolState.token0Program;
    
    const raydiumInputToken = new PublicKey("MEW1gQWJ3nEXg2qgERiKu7FAFj79PHvQVREQUzScPP5");
    const raydiumInputTokenProgram = new PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA");

    

    const poolAddress = "879F697iuDJGMevRkRcnW21fcXiAeLJK1ffsw2ATebce";
    const amm = new PublicKey("879F697iuDJGMevRkRcnW21fcXiAeLJK1ffsw2ATebce");
    const ammProgram = new PublicKey("675kPX9MHTjS2zt1qfr1NYHuzeLXfQM9H24wFSUt1Mp8");
    const ammAuthority = new PublicKey("5Q544fKrFoe6tsEbD7S8EmxGTJYAKtTVhAW5Q5pge4j1");
    const tokenProgram = new PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA");


    const inputTokenAta = new PublicKey("BvNjYJekE9D4cLBQXezBmHwTNd9Uxw48DQDvD31ZNPoQ"); // MEW ATA
    const outputTokenAta = new PublicKey("7aUjBeFzXVKiPo8Sm1hy6X3nmmJMNepSjCBAmmhjFU7y"); // WSOL ATA

    const [auth] = await getAuthAddress(ammProgram);

    // const pool = await raydium.api.fetchPoolById({ ids: poolAddress});

    // console.log("POOL: ", pool);
    console.log("poolAddress: ", poolAddress.toString());
    console.log("auth: ", auth.toString());
    
    const market = new PublicKey("CujsiQUzNUPKTADPQ67XKJKbaVo4KpzEXvNPp1gXzQKH");

    const OPENBOOK_PROGRAM_ID = new PublicKey('srmqPvymJeFKQ4zGQed1GFppgkRHL9kaELCbyksJtPX') // Serum v3 / OpenBook v1

    const connection = program.provider.connection;
    const marketData = await Market.load(connection, market, {}, OPENBOOK_PROGRAM_ID)

    console.log({marketData});


    // MARKET DATA
    const ammOpenOrders = new PublicKey("CV3Gq5M2R7KRU5ey4LpnZYRR7r7vzKoV9Bt4mZ8P6bSB");
    const ammTargetOrders = new PublicKey("8a5jBRCN48jdDa4cdE7gDAvFm2Fm7DHcsM7gjxj32C1B");
    const ammCoinVault = new PublicKey("4HqAjFKuQX7tnXEkxsjGQha3G4bcgER8qPXRahn9gj8F");
    const ammPcVault = new PublicKey("BhNdEGJef9jSqT1iCEkFZ2bYZCdpC1vuiWtqDt87vBVp");

    const marketProgram = new PublicKey("srmqPvymJeFKQ4zGQed1GFppgkRHL9kaELCbyksJtPX");
    const marketBids = new PublicKey("3UEkNEadhgucTYmWwX5hzXz5Lgwx432zaXVJ7HYJtf5N");
    const marketAsks = new PublicKey("7KnmYZwLikVJRsPYBfXWPoWc7VonH47d76BLUev1BjxQ");
    const marketEventQueue = new PublicKey("3vc6GURj5WpUDjaYoKkwb5DQuZEaLVvtzHDa2iuZccwF");
    const marketCoinVault = new PublicKey("HSpvgHuwGkgzaGKtVkGFb584MRFVZRKwzpVwKcQQLjb5");
    const marketPcVault = new PublicKey("7ARku7xpPfUJf3SmHHXKHDDUTZKbDYq67scMDr3TcCTU");
    const marketVaultSigner = ammAuthority;

    // Meteora DLMM Pool
    const POOL_ADDRESS = new PublicKey("t4gdAK5g1mDcdS9VKd662P2KE17m6uqzMHJFDgpsBAo");
    
    const dlmmPool = await DLMM.create(anchor.getProvider().connection, POOL_ADDRESS);

    const eventAuthority = new PublicKey("D1ZN9Wj1fRSUQfCjhvnu1hqDMT7hzjzBBpi12nVniYD6")
    const dlmmProgram = new PublicKey("LBUZKhRxPF3XUpBCjp4YzTKgLccjZhTSDM9YuVaPwxo");

    const swapYtoX = false;
    const binArrays = await dlmmPool.getBinArrayForSwap(swapYtoX);
    const swapQuote = await dlmmPool.swapQuote(amount_in, swapYtoX, new BN(5), binArrays)

    console.log("swapQuote : ", swapQuote);

    // try {
    //     const accounts = {
    //         payer: owner.publicKey,
    //         ammProgram: ammProgram,
    //         amm: amm,
    //         ammAuthority: ammAuthority,
    //         ammOpenOrders: ammOpenOrders,
    //         ammCoinVault: ammCoinVault,
    //         ammPcVault: ammPcVault,
    //         marketProgram: marketProgram,
    //         market: market,
    //         marketBids: marketBids,
    //         marketAsks: marketAsks,
    //         marketEventQueue: marketEventQueue,
    //         marketCoinVault: marketCoinVault,
    //         marketPcVault: marketPcVault,
    //         marketVaultSigner: marketVaultSigner,
    //         userTokenSource: inputTokenAta,
    //         userTokenDestination: outputTokenAta,
    //         tokenProgram: tokenProgram,

    //         inputTokenAta: inputTokenAta,
    //         outputTokenAta: outputTokenAta,

    //         meteoraLbPair: POOL_ADDRESS,
    //         meteoraBinExtension: dlmmProgram,
    //         meteoraReserveX: dlmmPool.lbPair.reserveX,
    //         meteoraReserveY: dlmmPool.lbPair.reserveY,
    //         userTokenIn: outputTokenAta,
    //         userTokenOut: inputTokenAta,
    //         meteoraTokenXMint: dlmmPool.lbPair.tokenXMint,
    //         meteoraTokenYMint: dlmmPool.lbPair.tokenYMint,
    //         meteoraOracle: dlmmPool.lbPair.oracle,
    //         meteoraHostFeeIn: dlmmProgram,
    //         user: owner.publicKey,
    //         meteoraEventAuthority: eventAuthority,
    //         meteoraTokenXProgram: raydiumOutputTokenProgram,
    //         meteoraTokenYProgram: raydiumInputTokenProgram,
    //         dlmm_program: dlmmProgram,
    //     };

    //     console.log("accounts: ", accounts);

    //     const tx = await program.methods
    //     .arbitrageAmm(amount_in, amount_out, false)
    //     .accounts(accounts)
    //     .remainingAccounts(swapQuote.binArraysPubkey.map((binArray) => {
    //         return {
    //             pubkey: binArray,
    //             isWritable: true,
    //             isSigner: false,
    //         }
    //     }))
    //     .rpc({
    //       skipPreflight: true,
    //       preflightCommitment: 'confirmed',
    //       maxRetries: 2,
    //     });
    
    
    //     console.log("tx: ", tx);
    // } catch (error) {
    //     console.error("Error: ", error);
    // }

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