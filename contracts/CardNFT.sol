// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/utils/Base64.sol";
import "@openzeppelin/contracts/utils/Strings.sol";

/// @title CardNFT - Kartu nama digital sebagai NFT, metadata & gambar 100% on-chain
contract CardNFT is ERC721 {
    using Strings for uint256;

    struct Card {
        string name;
        string title;   // jabatan / role
        string skills;  // dipisah koma: "Solidity,React,UI"
        string links;   // dipisah koma: "github.com/x,x.com/y"
        uint8 theme;    // 0..3
    }

    uint256 public totalMinted;
    mapping(uint256 => Card) private _cards;
    mapping(address => uint256) public cardOf; // 1 wallet = 1 kartu (0 = belum punya)

    event CardMinted(address indexed owner, uint256 indexed tokenId);
    event CardUpdated(uint256 indexed tokenId);

    constructor() ERC721("OnChain Business Card", "CARD") {}

    function mint(Card calldata c) external returns (uint256 id) {
        require(cardOf[msg.sender] == 0, "Wallet already has a card");
        _validate(c);
        id = ++totalMinted;
        _cards[id] = c;
        _safeMint(msg.sender, id); // cardOf diisi di _update
        emit CardMinted(msg.sender, id);
    }

    function update(uint256 id, Card calldata c) external {
        require(ownerOf(id) == msg.sender, "Not the owner");
        _validate(c);
        _cards[id] = c;
        emit CardUpdated(id);
    }

    function getCard(uint256 id) external view returns (Card memory, address owner) {
        owner = ownerOf(id);
        return (_cards[id], owner);
    }

    // Jaga mapping cardOf tetap benar ketika NFT dipindah
    function _update(address to, uint256 id, address auth) internal override returns (address from) {
        from = super._update(to, id, auth);
        if (from != address(0)) cardOf[from] = 0;
        if (to != address(0)) {
            require(cardOf[to] == 0, "Recipient already has a card");
            cardOf[to] = id;
        }
    }

    function _validate(Card calldata c) private pure {
        require(bytes(c.name).length > 0 && bytes(c.name).length <= 40, "Name must be 1-40 characters");
        require(bytes(c.title).length <= 60, "Title max 60 characters");
        require(bytes(c.skills).length <= 120, "Skills max 120 characters");
        require(bytes(c.links).length <= 200, "Links max 200 characters");
        require(c.theme < 4, "Invalid theme");
    }

    // ---------- Metadata on-chain ----------
    function tokenURI(uint256 id) public view override returns (string memory) {
        _requireOwned(id);
        Card memory c = _cards[id];
        string memory img = Base64.encode(bytes(_svg(id, c)));
        string memory json = string.concat(
            '{"name":"', _esc(c.name), ' #', id.toString(),
            '","description":"On-chain digital business card. ', _esc(c.title),
            '","attributes":[{"trait_type":"Skills","value":"', _esc(c.skills),
            '"},{"trait_type":"Theme","value":"', uint256(c.theme).toString(),
            '"}],"image":"data:image/svg+xml;base64,', img, '"}'
        );
        return string.concat("data:application/json;base64,", Base64.encode(bytes(json)));
    }

    function _svg(uint256 id, Card memory c) private pure returns (string memory) {
        string[4] memory a = ["#7c3aed", "#0ea5e9", "#f43f5e", "#10b981"];
        string[4] memory b = ["#1e1b4b", "#0c4a6e", "#4c0519", "#022c22"];
        uint8 t = c.theme;
        // Gaya hologram: warna tema sebagai dasar, lapisan pelangi (h), garis cetak halus (p),
        // bayangan kiri supaya teks putih tetap terbaca (s), chip dan stiker hologram, tepi bercahaya.
        string memory defs = string.concat(
            '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="', a[t],
            '"/><stop offset="1" stop-color="', b[t], '"/></linearGradient>',
            '<linearGradient id="h" x1="0" y1="0" x2="1" y2=".7"><stop offset="0" stop-color="#00e5ff"/><stop offset=".25" stop-color="#7dffcf"/>',
            '<stop offset=".5" stop-color="#fff27a"/><stop offset=".75" stop-color="#ff8ad8"/><stop offset="1" stop-color="#6ad7ff"/></linearGradient>',
            '<linearGradient id="s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset=".7" stop-color="#000" stop-opacity="0"/></linearGradient>',
            '<pattern id="p" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><rect width="1" height="7" fill="#fff" opacity=".07"/></pattern></defs>'
        );
        string memory art = string.concat(
            '<rect width="600" height="340" rx="24" fill="url(#g)"/>',
            '<rect width="600" height="340" rx="24" fill="url(#h)" opacity=".38"/>',
            '<rect width="600" height="340" rx="24" fill="url(#p)"/>',
            '<rect width="600" height="340" rx="24" fill="url(#s)"/>',
            '<rect x="490" y="40" width="70" height="50" rx="10" fill="url(#h)" opacity=".9"/>',
            '<path d="M490 57h70M490 73h70M513 40v50M537 40v50" stroke="#000" stroke-opacity=".18"/>',
            '<circle cx="525" cy="275" r="28" fill="url(#h)" opacity=".75"/><circle cx="525" cy="275" r="18" fill="none" stroke="#fff" stroke-opacity=".5"/>',
            '<rect x="1" y="1" width="598" height="338" rx="23" fill="none" stroke="#fff" stroke-opacity=".35"/>'
        );
        return string.concat(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 340">', defs, art,
            '<text x="40" y="70" font-family="monospace" font-size="14" fill="#fff" opacity=".75">ON-CHAIN CARD #', id.toString(), '</text>',
            '<text x="40" y="150" font-family="sans-serif" font-size="40" font-weight="700" fill="#fff">', _esc(c.name), '</text>',
            '<text x="40" y="190" font-family="sans-serif" font-size="20" fill="#fff" opacity=".9">', _esc(c.title), '</text>',
            '<text x="40" y="250" font-family="monospace" font-size="15" fill="#fff">', _esc(c.skills), '</text>',
            '<text x="40" y="300" font-family="monospace" font-size="12" fill="#fff" opacity=".75">', _esc(c.links), '</text>',
            '</svg>'
        );
    }
    /// Escape karakter berbahaya untuk JSON & SVG
    function _esc(string memory s) private pure returns (string memory) {
        bytes memory i = bytes(s);
        bytes memory o = new bytes(i.length * 6);
        uint256 n;
        for (uint256 k; k < i.length; k++) {
            bytes1 ch = i[k];
            bytes memory r;
            if (ch == "<") r = "&lt;";
            else if (ch == ">") r = "&gt;";
            else if (ch == "&") r = "&amp;";
            else if (ch == '"') r = "&quot;";
            else if (ch == "\\") r = "&#92;";
            else if (uint8(ch) < 0x20) r = " ";
            else { o[n++] = ch; continue; }
            for (uint256 j; j < r.length; j++) o[n++] = r[j];
        }
        assembly { mstore(o, n) }
        return string(o);
    }
}
