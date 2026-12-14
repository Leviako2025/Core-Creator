// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Enumerable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Base64.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Strings.sol";

contract HolographicCharacters is ERC721Enumerable, Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;
    using Strings for uint256;

    uint256 public constant MAX_SUPPLY = 1000;
    IERC20 public immutable paymentToken;
    address public treasury;
    uint256 public mintPrice;
    uint256 private nextTokenId = 1;

    error InvalidAddress();
    error SoldOut();

    constructor(address paymentTokenAddress)
        ERC721("Core Holographic Characters", "COREHOLO")
        Ownable(msg.sender)
    {
        if (paymentTokenAddress == address(0)) revert InvalidAddress();
        paymentToken = IERC20(paymentTokenAddress);
        treasury = msg.sender;
    }

    function mintCharacter() external nonReentrant {
        if (nextTokenId > MAX_SUPPLY) revert SoldOut();

        if (mintPrice > 0) {
            paymentToken.safeTransferFrom(msg.sender, treasury, mintPrice);
        }

        uint256 tokenId = nextTokenId++;
        _safeMint(msg.sender, tokenId);
    }

    function setMintPrice(uint256 newPrice) external onlyOwner {
        mintPrice = newPrice;
    }

    function setTreasury(address newTreasury) external onlyOwner {
        if (newTreasury == address(0)) revert InvalidAddress();
        treasury = newTreasury;
    }

    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        _requireOwned(tokenId);

        string memory color = _accentColor(tokenId);
        string memory number = tokenId.toString();
        string memory svg = string.concat(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">',
            '<defs><radialGradient id="space"><stop stop-color="#172b61"/>',
            '<stop offset="1" stop-color="#030611"/></radialGradient>',
            '<linearGradient id="body" x2="0" y2="1"><stop stop-color="',
            color,
            '"/><stop offset="1" stop-color="#16134b"/></linearGradient></defs>',
            '<path fill="url(#space)" d="M0 0h512v512H0z"/>',
            '<circle cx="70" cy="85" r="2" fill="#fff"/>',
            '<circle cx="429" cy="112" r="3" fill="#b5f8ff"/>',
            '<circle cx="92" cy="390" r="2" fill="#e1bbff"/>',
            '<circle cx="420" cy="376" r="2" fill="#fff"/>',
            '<ellipse cx="256" cy="284" rx="146" ry="48" fill="none" stroke="',
            color,
            '" stroke-opacity=".72" stroke-width="4" transform="rotate(-18 256 284)"/>',
            '<path d="M188 184 214 126l42-26 42 26 26 58-12 42H200z" fill="url(#body)" stroke="',
            color,
            '" stroke-width="5"/>',
            '<path d="M193 225c-31 13-48 54-45 113l20 66h176l20-66c3-59-14-100-45-113l-31 23h-64z" fill="url(#body)" stroke="',
            color,
            '" stroke-width="5"/>',
            '<path d="m210 130-29-44 4 82m117-38 29-44-4 82" fill="',
            color,
            '" stroke="#d7fbff" stroke-width="5"/>',
            '<path d="M207 182h31m36 0h31" stroke="#fff" stroke-width="10" stroke-linecap="round"/>',
            '<path d="m256 235 14 26-14 27-14-27z" fill="#fff" stroke="',
            color,
            '" stroke-width="5"/>',
            '<path d="M256 289v76m-32-37h64" stroke="',
            color,
            '" stroke-width="5" opacity=".8"/>',
            '<circle cx="256" cy="261" r="154" fill="none" stroke="',
            color,
            '" stroke-opacity=".18" stroke-width="2"/>',
            '<text x="256" y="461" text-anchor="middle" fill="#eafaff" ',
            'font-family="Arial,sans-serif" font-size="21" letter-spacing="5">CORE CHARACTER #',
            number,
            '</text></svg>'
        );
        string memory metadata = string.concat(
            '{"name":"Holographic Character #',
            number,
            '","description":"An on-chain holographic being from the Core Creator galaxy.",',
            '"image":"data:image/svg+xml;base64,',
            Base64.encode(bytes(svg)),
            '","attributes":[{"trait_type":"Class","value":"',
            _className(tokenId),
            '"},{"trait_type":"Token ID","value":"',
            number,
            '"}]}'
        );

        return string.concat("data:application/json;base64,", Base64.encode(bytes(metadata)));
    }

    function _accentColor(uint256 tokenId) private pure returns (string memory) {
        uint256 classId = (tokenId - 1) % 3;
        if (classId == 0) return "#49eaff";
        if (classId == 1) return "#c178ff";
        return "#ffd36b";
    }

    function _className(uint256 tokenId) private pure returns (string memory) {
        uint256 classId = (tokenId - 1) % 3;
        if (classId == 0) return "Nebula";
        if (classId == 1) return "Astral";
        return "Solar";
    }

    function _update(address to, uint256 tokenId, address auth)
        internal
        override(ERC721, ERC721Enumerable)
        returns (address)
    {
        return super._update(to, tokenId, auth);
    }

    function _increaseBalance(address account, uint128 amount)
        internal
        override(ERC721, ERC721Enumerable)
    {
        super._increaseBalance(account, amount);
    }

    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC721, ERC721Enumerable)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
