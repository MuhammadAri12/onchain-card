const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

async function main() {
  const Card = await hre.ethers.getContractFactory("CardNFT");
  const card = await Card.deploy();
  await card.waitForDeployment();
  const address = await card.getAddress();
  const { chainId } = await hre.ethers.provider.getNetwork();
  console.log(`CardNFT ter-deploy di ${address} (chainId ${chainId})`);

  // Tulis otomatis alamat + ABI ke frontend
  const abi = JSON.parse(fs.readFileSync(
    path.join(__dirname, "../artifacts/contracts/CardNFT.sol/CardNFT.json"))).abi;
  const out = `// File ini dibuat otomatis oleh scripts/deploy.js
window.CARD_CONFIG = ${JSON.stringify({ address, chainId: Number(chainId), abi }, null, 2)};
`;
  fs.writeFileSync(path.join(__dirname, "../frontend/contract.js"), out);
  console.log("frontend/contract.js diperbarui");
}

main().catch((e) => { console.error(e); process.exit(1); });
