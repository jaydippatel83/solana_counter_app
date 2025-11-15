# Solana Counter App

A Next.js web application to interact with a Solana counter program on Devnet.

## Features

- Connect/create wallet automatically
- Initialize counter account
- Increment counter
- Decrement counter
- Set counter to a specific value
- Close counter account

## Setup

1. Install dependencies:
```bash
yarn install
```

2. Build the Anchor program (if not already built):
```bash
anchor build
```

3. Deploy the program to Devnet (if not already deployed):
```bash
anchor deploy
```

4. Run the development server:
```bash
yarn dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser

## How It Works

- The app automatically creates or loads a wallet from `./wallets/user-wallet.json`
- The counter account keypair is stored in browser localStorage
- All transactions are sent to Solana Devnet
- The app uses the Anchor framework to interact with the on-chain program

## Program ID

The program is deployed at: `9zHmFM4RbsHrXNKkoSZyPoCyWHZNB4CsSuQWMryzrvcK`

## Notes

- Wallets are stored locally for development purposes
- The app requests an airdrop of 2 SOL when creating a new wallet
- Make sure you have the Anchor program built and deployed before using the UI

