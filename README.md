# OnChain Card: NFT business cards for Web3 networking

A digital business card minted as an ERC-721 NFT. The card image (an SVG) and its metadata live **entirely inside the smart contract**: no IPFS, no server. Every card gets a QR code, and anyone who scans it sees the card and the owner's wallet straight from the blockchain, without a wallet of their own.

**Live demo:** https://onchain.ariwzz.site
**Contract (Sepolia):** [`0x357f46dC4693c0b96e58a3ee1Af4b15F76CB9731`](https://sepolia.etherscan.io/address/0x357f46dC4693c0b96e58a3ee1Af4b15F76CB9731)

![OnChain Card website](docs/screenshot.png)

## Launch video

[![Watch the 45-second launch video](docs/video-thumbnail.png)](https://github.com/MuhammadAri12/onchain-card/releases/tag/v1.0)

Click the image to watch the 45-second launch video (16:9 and 9:16 versions).

## Features

- **Fully on-chain card:** `tokenURI` returns JSON and a 600×340 SVG as base64, built in Solidity. User input is escaped before it goes into the SVG.
- **One wallet, one card:** the rule holds even after the NFT is transferred.
- **Update without a new token:** change your role or skills from the same wallet; the token ID and QR code stay the same.
- **QR that opens without a wallet:** the card page reads the contract through a public RPC.
- **Proof of ownership:** the owner signs a message (free, no gas) and the page checks it against `ownerOf`.
- **Four holographic themes** with a live 3D preview while you type.

## Tech stack

| Part | Tools |
|---|---|
| Smart contract | Solidity 0.8.24, OpenZeppelin ERC-721, Hardhat |
| Network | Ethereum Sepolia testnet |
| Frontend | Plain HTML, CSS and JavaScript, ethers.js, MetaMask |
| Hosting | Vercel, custom domain |

## Project structure

```
contracts/CardNFT.sol      Smart contract: mint, update, on-chain SVG tokenURI, one card per wallet
scripts/deploy.js          Deploys and writes the address and ABI to frontend/contract.js
test/CardNFT.test.js       Unit tests
frontend/index.html        Landing page and Studio: form, live preview, mint, QR
frontend/card/index.html   Page opened from the QR code: reads the chain, no wallet needed
frontend/qrstyle.js        Styled holographic QR code (rounded modules, rounded eyes)
```

## Run it locally

Requires Node.js 20+ and MetaMask.

```bash
npm install
npm test                 # run the contract tests
npm run node             # terminal 1: local Hardhat chain
npm run deploy:local     # terminal 2: deploy to the local chain
npm run web              # open http://localhost:5173
```

In MetaMask, add the network `http://127.0.0.1:8545` (chain ID 31337) and import one of the test accounts that `npm run node` prints.

## Deploy to Sepolia

1. Copy `.env.example` to `.env` and fill in `SEPOLIA_RPC_URL` and `PRIVATE_KEY`. Use a wallet made **only for testnet**, and never commit `.env`.
2. Run `npm run deploy:sepolia`. `frontend/contract.js` is updated automatically.
3. Optional: `npx hardhat verify --network sepolia <CONTRACT_ADDRESS>`.
4. `frontend/` is a static site: host it anywhere (Vercel, Netlify, GitHub Pages).

## How it was built

This project was built with AI-assisted coding (Claude Code): I set the direction, the features and the design, reviewed the output, and tested every step, from the contract and the website to the custom domain and the launch video.

## Ideas for later

- Deploy to a low-cost mainnet such as Base or Polygon.
- Profile photo, ENS name support, or a soulbound (non-transferable) card.

## License

MIT, see [LICENSE](LICENSE). Third-party files keep their own terms (see [NOTICE](NOTICE)): icons in `frontend/assets/icons` are listed with their licences in `icons-credits.json`.
