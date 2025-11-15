"use client";

import { useState, useEffect } from "react";
import * as anchor from "@coral-xyz/anchor";
import { Connection, Keypair, PublicKey, SystemProgram, Transaction, VersionedTransaction } from "@solana/web3.js";
import { Idl, Program } from "@coral-xyz/anchor"; 
import IDL from "../../target/idl/counter.json";

const PROGRAM_ID = new PublicKey("9zHmFM4RbsHrXNKkoSZyPoCyWHZNB4CsSuQWMryzrvcK");
const CLUSTER_URL = "https://api.devnet.solana.com";

export default function CounterApp() {
  const [connection, setConnection] = useState<Connection | null>(null);
  const [wallet, setWallet] = useState<Keypair | null>(null);
  const [program, setProgram] = useState<Program | null>(null);
  const [counterKeypair, setCounterKeypair] = useState<Keypair | null>(null);
  const [counter, setCounter] = useState<PublicKey | null>(null);
  const [count, setCount] = useState<number | null>(null);
  const [loading, setLoading] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);
  const [setValue, setSetValue] = useState<string>("");

  useEffect(() => {
    initializeConnection();
  }, []);

  const initializeConnection = async () => {
    try {
      const conn = new Connection(CLUSTER_URL, "confirmed");
      setConnection(conn);
      setMessage({ type: "info", text: "Connected to Solana Devnet" });
    } catch (error: any) {
      setMessage({ type: "error", text: `Connection error: ${error.message}` });
    }
  };

  const connectWallet = async () => {
    if (!connection) {
      setMessage({ type: "error", text: "Connection not initialized" });
      return;
    }

    setLoading("Connecting wallet...");
    setMessage(null);

    try {
      // Get or create wallet via API route
      const response = await fetch("/api/wallet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "getOrCreate" }),
      });

      if (!response.ok) {
        throw new Error("Failed to get or create wallet");
      }

      const { publicKey, secretKey } = await response.json() as { publicKey: string, secretKey: number[] };
      const userWallet = Keypair.fromSecretKey(new Uint8Array(secretKey));
      setWallet(userWallet);

      const provider = new anchor.AnchorProvider(
        connection,
        {
          publicKey: userWallet.publicKey,
          signTransaction: async (tx) => {
            if (tx instanceof Transaction) {
              tx.partialSign(userWallet);
            } else if (tx instanceof VersionedTransaction) {
              tx.sign([userWallet]);
            }
            return tx;
          },
          signAllTransactions: async (txs) => {
            return txs.map((tx) => {
              if (tx instanceof Transaction) {
                tx.partialSign(userWallet);
              } else if (tx instanceof VersionedTransaction) {
                tx.sign([userWallet]);
              }
              return tx;
            });
          },
        },
        { commitment: "confirmed" }
      );

      anchor.setProvider(provider);

      const programInstance = new Program(
        IDL as anchor.Idl,
        provider
      );
      setProgram(programInstance);

      // Get or create counter keypair (stored in localStorage for browser)
      const COUNTER_KEYPAIR_KEY = "solana_counter_keypair";
      let counterKp: Keypair;
      
      const storedKeypair = localStorage.getItem(COUNTER_KEYPAIR_KEY);
      if (storedKeypair) {
        const secretKey = JSON.parse(storedKeypair);
        counterKp = Keypair.fromSecretKey(new Uint8Array(secretKey));
      } else {
        counterKp = Keypair.generate();
        localStorage.setItem(
          COUNTER_KEYPAIR_KEY,
          JSON.stringify(Array.from(counterKp.secretKey))
        );
      }

      setCounterKeypair(counterKp);
      setCounter(counterKp.publicKey);

      setMessage({
        type: "success",
        text: `Wallet connected: ${userWallet.publicKey.toBase58().slice(0, 8)}...`,
      });

      // Try to fetch counter if it exists
      await fetchCounter(programInstance, counterKp.publicKey);
    } catch (error: any) {
      setMessage({ type: "error", text: `Wallet error: ${error.message}` });
    } finally {
      setLoading(null);
    }
  };

  const fetchCounter = async (prog: Program<anchor.Idl>, counterPda: PublicKey) => {
    try {
      const counterAccount = await (prog.account as any).counter.fetch(counterPda);
      setCount(counterAccount.count);
    } catch (error) {
      // Counter doesn't exist yet
      setCount(null);
    }
  };

  const initialize = async () => {
    if (!program || !wallet || !counter || !counterKeypair) {
      setMessage({ type: "error", text: "Please connect wallet first" });
      return;
    }

    setLoading("Initializing counter...");
    setMessage(null);

    try {
      const tx = await program.methods
        .initialize()
        .accounts({
          payer: wallet.publicKey,
          counter: counter,
          systemProgram: SystemProgram.programId,
        })
        .signers([counterKeypair])
        .rpc();

      setMessage({
        type: "success",
        text: `Counter initialized! Transaction: ${tx.slice(0, 8)}...`,
      });

      await fetchCounter(program, counter);
    } catch (error: any) {
      setMessage({ type: "error", text: `Initialize error: ${error.message}` });
    } finally {
      setLoading(null);
    }
  };

  const increment = async () => {
    if (!program || !counter) {
      setMessage({ type: "error", text: "Please connect wallet first" });
      return;
    }

    setLoading("Incrementing...");
    setMessage(null);

    try {
      const tx = await program.methods
        .increment()
        .accounts({
          counter: counter,
        })
        .rpc();

      setMessage({
        type: "success",
        text: `Incremented! Transaction: ${tx.slice(0, 8)}...`,
      });

      await fetchCounter(program, counter);
    } catch (error: any) {
      setMessage({ type: "error", text: `Increment error: ${error.message}` });
    } finally {
      setLoading(null);
    }
  };

  const decrement = async () => {
    if (!program || !counter) {
      setMessage({ type: "error", text: "Please connect wallet first" });
      return;
    }

    setLoading("Decrementing...");
    setMessage(null);

    try {
      const tx = await program.methods
        .decrement()
        .accounts({
          counter: counter,
        })
        .rpc();

      setMessage({
        type: "success",
        text: `Decremented! Transaction: ${tx.slice(0, 8)}...`,
      });

      await fetchCounter(program, counter);
    } catch (error: any) {
      setMessage({ type: "error", text: `Decrement error: ${error.message}` });
    } finally {
      setLoading(null);
    }
  };

  const setCounterValue = async () => {
    if (!program || !counter) {
      setMessage({ type: "error", text: "Please connect wallet first" });
      return;
    }

    const value = parseInt(setValue);
    if (isNaN(value) || value < 0 || value > 255) {
      setMessage({ type: "error", text: "Please enter a valid number (0-255)" });
      return;
    }

    setLoading("Setting value...");
    setMessage(null);

    try {
      const tx = await program.methods
        .set(value)
        .accounts({
          counter: counter,
        })
        .rpc();

      setMessage({
        type: "success",
        text: `Counter set to ${value}! Transaction: ${tx.slice(0, 8)}...`,
      });

      setSetValue("");
      await fetchCounter(program, counter);
    } catch (error: any) {
      setMessage({ type: "error", text: `Set error: ${error.message}` });
    } finally {
      setLoading(null);
    }
  };

  const closeCounter = async () => {
    if (!program || !wallet || !counter) {
      setMessage({ type: "error", text: "Please connect wallet first" });
      return;
    }

    if (!confirm("Are you sure you want to close the counter account?")) {
      return;
    }

    setLoading("Closing counter...");
    setMessage(null);

    try {
      const tx = await program.methods
        .close()
        .accounts({
          payer: wallet.publicKey,
          counter: counter,
        })
        .rpc();

      setMessage({
        type: "success",
        text: `Counter closed! Transaction: ${tx.slice(0, 8)}...`,
      });

      setCount(null);
    } catch (error: any) {
      setMessage({ type: "error", text: `Close error: ${error.message}` });
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="container">
      <h1>Solana Counter App</h1>

      {!wallet ? (
        <div>
          <p style={{ marginBottom: "1rem", textAlign: "center" }}>
            Connect your wallet to interact with the counter program
          </p>
          <div style={{ textAlign: "center" }}>
            <button
              className="button"
              onClick={connectWallet}
              disabled={loading !== null}
            >
              {loading ? "Connecting..." : "Connect Wallet"}
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="wallet-info">
            <strong>Wallet:</strong> {wallet.publicKey.toBase58()}
            <br />
            <strong>Counter PDA:</strong> {counter?.toBase58()}
          </div>

          <div className="counter-display">
            <div className="counter-label">Current Count</div>
            <div className="counter-value">
              {count !== null ? count : "Not initialized"}
            </div>
          </div>

          <div className="button-group">
            {count === null ? (
              <button
                className="button"
                onClick={initialize}
                disabled={loading !== null}
              >
                {loading === "Initializing counter..." ? "Initializing..." : "Initialize Counter"}
              </button>
            ) : (
              <>
                <button
                  className="button"
                  onClick={increment}
                  disabled={loading !== null}
                >
                  {loading === "Incrementing..." ? "Incrementing..." : "Increment (+1)"}
                </button>
                <button
                  className="button"
                  onClick={decrement}
                  disabled={loading !== null}
                >
                  {loading === "Decrementing..." ? "Decrementing..." : "Decrement (-1)"}
                </button>
                <button
                  className="button button-danger"
                  onClick={closeCounter}
                  disabled={loading !== null}
                >
                  {loading === "Closing counter..." ? "Closing..." : "Close Counter"}
                </button>
              </>
            )}
          </div>

          {count !== null && (
            <div>
              <h2>Set Counter Value</h2>
              <div className="input-group">
                <label htmlFor="setValue">Enter value (0-255):</label>
                <input
                  id="setValue"
                  type="number"
                  min="0"
                  max="255"
                  value={setValue}
                  onChange={(e) => setSetValue(e.target.value)}
                  placeholder="Enter a number"
                />
              </div>
              <div style={{ textAlign: "center" }}>
                <button
                  className="button"
                  onClick={setCounterValue}
                  disabled={loading !== null || !setValue}
                >
                  {loading === "Setting value..." ? "Setting..." : "Set Value"}
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {message && (
        <div className={`status ${message.type}`}>
          {message.text}
        </div>
      )}

      {loading && loading !== "Connecting wallet..." && (
        <div className="status info">
          {loading}
        </div>
      )}
    </div>
  );
}

