const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("CardNFT", () => {
  const card = { name: "Arial", title: "Web3 Dev", skills: "Solidity,React", links: "github.com/arial", theme: 1 };

  it("mint, baca, update, dan tokenURI on-chain", async () => {
    const [a, b] = await ethers.getSigners();
    const c = await (await ethers.getContractFactory("CardNFT")).deploy();
    await c.mint(card);
    expect(await c.cardOf(a.address)).to.equal(1n);
    const [data, owner] = await c.getCard(1);
    expect(data.name).to.equal("Arial");
    expect(owner).to.equal(a.address);

    await expect(c.mint(card)).to.be.revertedWith("Wallet already has a card");
    await expect(c.connect(b).update(1, card)).to.be.revertedWith("Not the owner");

    const uri = await c.tokenURI(1);
    const json = JSON.parse(Buffer.from(uri.split(",")[1], "base64").toString());
    expect(json.image).to.match(/^data:image\/svg\+xml;base64,/);
  });

  it("escape input berbahaya", async () => {
    const c = await (await ethers.getContractFactory("CardNFT")).deploy();
    await c.mint({ ...card, name: '<script>"x"</script>' });
    const json = JSON.parse(Buffer.from((await c.tokenURI(1)).split(",")[1], "base64").toString());
    expect(json.name).to.not.include("<script>");
  });
});
