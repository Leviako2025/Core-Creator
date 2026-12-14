import { ethers } from "ethers";

const BASE_SEPOLIA_CHAIN_ID = 84532n;
const BASE_SEPOLIA_CHAIN_HEX = "0x14a34";
const BASE_SEPOLIA_RPC = "https://sepolia.base.org";
const COLLECTION_STORAGE_KEY = "core-creator-nft-contract";

const NFT_ABI = [
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function totalSupply() view returns (uint256)",
  "function MAX_SUPPLY() view returns (uint256)",
  "function mintPrice() view returns (uint256)",
  "function paymentToken() view returns (address)",
  "function balanceOf(address owner) view returns (uint256)",
  "function tokenOfOwnerByIndex(address owner, uint256 index) view returns (uint256)",
  "function tokenURI(uint256 tokenId) view returns (string)",
  "function mintCharacter()"
];

const PAYMENT_TOKEN_ABI = [
  "function decimals() view returns (uint8)",
  "function symbol() view returns (string)",
  "function balanceOf(address owner) view returns (uint256)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function approve(address spender, uint256 amount) returns (bool)"
];

function errorText(error) {
  if (error?.code === 4001 || error?.code === "ACTION_REJECTED") {
    return "Wallet request was rejected.";
  }

  return error?.shortMessage || error?.reason || error?.message || "Unknown error.";
}

export function initializeNftCollection() {
  const connectButton = document.getElementById("connectWallet");
  const loadButton = document.getElementById("loadCollection");
  const mintButton = document.getElementById("mintCharacter");
  const addressInput = document.getElementById("nftContractAddress");
  const walletStatus = document.getElementById("walletStatus");
  const collectionStatus = document.getElementById("collectionStatus");
  const collectionStats = document.getElementById("collectionStats");
  const ownedCharacters = document.getElementById("ownedCharacters");

  let walletProvider = null;
  let signer = null;
  let walletAddress = "";
  let collection = null;
  let collectionAddress = "";
  let paymentTokenAddress = "";
  let paymentDecimals = 18;
  let paymentSymbol = "tokens";

  let savedAddress = "";
  let storageWarning = "";
  try {
    savedAddress = localStorage.getItem(COLLECTION_STORAGE_KEY) || "";
  } catch {
    storageWarning = "Browser storage is unavailable; re-enter the collection address next visit.";
  }

  if (savedAddress && ethers.isAddress(savedAddress)) {
    addressInput.value = ethers.getAddress(savedAddress);
  }

  if (storageWarning) setCollectionStatus(storageWarning);

  function setCollectionStatus(message) {
    collectionStatus.textContent = message;
  }

  function setWalletStatus(message) {
    walletStatus.textContent = message;
  }

  function updateButtons() {
    mintButton.disabled = !collection || !signer || !walletAddress;
    connectButton.textContent = signer && walletAddress ? "Wallet connected" : "Connect wallet";
  }

  function readProvider() {
    if (walletProvider) return walletProvider;
    return new ethers.JsonRpcProvider(BASE_SEPOLIA_RPC, Number(BASE_SEPOLIA_CHAIN_ID));
  }

  async function connectWallet() {
    if (!window.ethereum) {
      throw new Error("No compatible wallet found. Install a browser wallet such as MetaMask.");
    }

    walletProvider = new ethers.BrowserProvider(window.ethereum);
    await walletProvider.send("eth_requestAccounts", []);
    let network = await walletProvider.getNetwork();

    if (network.chainId !== BASE_SEPOLIA_CHAIN_ID) {
      try {
        await window.ethereum.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId: BASE_SEPOLIA_CHAIN_HEX }]
        });
      } catch (error) {
        if (error.code !== 4902) throw error;

        await window.ethereum.request({
          method: "wallet_addEthereumChain",
          params: [{
            chainId: BASE_SEPOLIA_CHAIN_HEX,
            chainName: "Base Sepolia",
            nativeCurrency: { name: "Sepolia Ether", symbol: "ETH", decimals: 18 },
            rpcUrls: [BASE_SEPOLIA_RPC],
            blockExplorerUrls: ["https://sepolia.basescan.org"]
          }]
        });
      }

      walletProvider = new ethers.BrowserProvider(window.ethereum);
      network = await walletProvider.getNetwork();
      if (network.chainId !== BASE_SEPOLIA_CHAIN_ID) {
        throw new Error("Switch your wallet to Base Sepolia to continue.");
      }
    }

    signer = await walletProvider.getSigner();
    walletAddress = await signer.getAddress();
    setWalletStatus(`Connected: ${walletAddress}`);
    updateButtons();

    if (collection) await loadOwnedCharacters();
  }

  async function loadCollection() {
    const enteredAddress = addressInput.value.trim();
    if (!ethers.isAddress(enteredAddress)) {
      throw new Error("Enter a valid deployed NFT contract address.");
    }

    const address = ethers.getAddress(enteredAddress);
    const provider = readProvider();
    const code = await provider.getCode(address);
    if (code === "0x") {
      throw new Error("No contract code found at that address on Base Sepolia.");
    }

    const candidate = new ethers.Contract(address, NFT_ABI, provider);
    const [name, symbol, totalSupply, maxSupply, mintPrice, tokenAddress] =
      await Promise.all([
        candidate.name(),
        candidate.symbol(),
        candidate.totalSupply(),
        candidate.MAX_SUPPLY(),
        candidate.mintPrice(),
        candidate.paymentToken()
      ]);

    collection = candidate;
    collectionAddress = address;
    paymentTokenAddress = ethers.getAddress(tokenAddress);
    addressInput.value = address;
    try {
      localStorage.setItem(COLLECTION_STORAGE_KEY, address);
      storageWarning = "";
    } catch {
      storageWarning = "Collection loaded, but browser storage is unavailable.";
    }

    let priceText = "Free";
    if (mintPrice > 0n) {
      const token = new ethers.Contract(paymentTokenAddress, PAYMENT_TOKEN_ABI, provider);
      [paymentDecimals, paymentSymbol] = await Promise.all([
        token.decimals(),
        token.symbol()
      ]);
      priceText = `${ethers.formatUnits(mintPrice, paymentDecimals)} ${paymentSymbol}`;
    }

    collectionStats.textContent =
      `${name} (${symbol}) · ${totalSupply.toString()} / ${maxSupply.toString()} · Mint: ${priceText}`;
    setCollectionStatus(storageWarning || "Collection loaded from Base Sepolia.");
    updateButtons();

    if (walletAddress) await loadOwnedCharacters();
  }

  async function loadOwnedCharacters() {
    if (!collection || !walletAddress) return;

    const reader = new ethers.Contract(collectionAddress, NFT_ABI, readProvider());
    const balance = await reader.balanceOf(walletAddress);
    const visibleCount = Number(balance > 20n ? 20n : balance);
    ownedCharacters.replaceChildren();

    const tokenIds = await Promise.all(
      Array.from({ length: visibleCount }, (_, index) =>
        reader.tokenOfOwnerByIndex(walletAddress, index)
      )
    );
    const tokenUris = await Promise.all(
      tokenIds.map((tokenId) => reader.tokenURI(tokenId))
    );

    for (let index = 0; index < tokenIds.length; index++) {
      const tokenId = tokenIds[index];
      const tokenUri = tokenUris[index];
      const encodedMetadata = tokenUri.split(",")[1];
      if (!tokenUri.startsWith("data:application/json;base64,") || !encodedMetadata) {
        throw new Error(`Character #${tokenId.toString()} has unsupported metadata.`);
      }

      const metadata = JSON.parse(window.atob(encodedMetadata));
      const card = document.createElement("article");
      card.className = "nftCard";

      const image = document.createElement("img");
      image.src = metadata.image;
      image.alt = metadata.name;
      image.loading = "lazy";

      const title = document.createElement("span");
      title.textContent = metadata.name;
      card.append(image, title);
      ownedCharacters.append(card);
    }

    if (balance > BigInt(visibleCount)) {
      const more = document.createElement("span");
      more.textContent = `Showing ${visibleCount} of ${balance.toString()} owned characters.`;
      more.style.gridColumn = "1 / -1";
      ownedCharacters.append(more);
    }

    if (balance === 0n) {
      setCollectionStatus("No characters owned yet. Mint one to start your collection.");
    } else {
      setCollectionStatus(`${balance.toString()} holographic character(s) owned.`);
    }
  }

  async function mintCharacter() {
    if (!signer || !collection || !walletAddress) {
      throw new Error("Connect a wallet and load the NFT collection first.");
    }

    const writer = new ethers.Contract(collectionAddress, NFT_ABI, signer);
    const price = await writer.mintPrice();

    if (price > 0n) {
      const token = new ethers.Contract(paymentTokenAddress, PAYMENT_TOKEN_ABI, signer);
      const balance = await token.balanceOf(walletAddress);
      if (balance < price) {
        throw new Error(`Insufficient ${paymentSymbol} balance for this mint.`);
      }

      const allowance = await token.allowance(walletAddress, collectionAddress);
      if (allowance < price) {
        setCollectionStatus("Approve the token allowance in your wallet to continue.");
        const approval = await token.approve(collectionAddress, price);
        setCollectionStatus("Waiting for token approval confirmation…");
        await approval.wait();
      }
    }

    setCollectionStatus("Confirm the mint transaction in your wallet…");
    const transaction = await writer.mintCharacter();
    setCollectionStatus(`Mint submitted: ${transaction.hash}`);
    await transaction.wait();

    setCollectionStatus("Mint confirmed. Updating your character collection…");
    await loadCollection();
    await loadOwnedCharacters();
  }

  connectButton.addEventListener("click", async () => {
    connectButton.disabled = true;
    try {
      await connectWallet();
    } catch (error) {
      setWalletStatus(errorText(error));
    } finally {
      connectButton.disabled = false;
      updateButtons();
    }
  });

  loadButton.addEventListener("click", async () => {
    loadButton.disabled = true;
    setCollectionStatus("Loading collection from Base Sepolia…");
    try {
      await loadCollection();
    } catch (error) {
      collection = null;
      collectionStats.textContent = "Collection not loaded.";
      setCollectionStatus(errorText(error));
    } finally {
      loadButton.disabled = false;
      updateButtons();
    }
  });

  mintButton.addEventListener("click", async () => {
    mintButton.disabled = true;
    try {
      await mintCharacter();
    } catch (error) {
      setCollectionStatus(errorText(error));
    } finally {
      updateButtons();
    }
  });

  if (window.ethereum?.on) {
    window.ethereum.on("accountsChanged", (accounts) => {
      walletAddress = accounts[0] || "";
      signer = null;
      walletProvider = null;
      setWalletStatus(walletAddress
        ? `Account changed: ${walletAddress}. Reconnect to continue.`
        : "Wallet disconnected.");
      updateButtons();
    });

    window.ethereum.on("chainChanged", () => {
      signer = null;
      walletProvider = null;
      walletAddress = "";
      setWalletStatus("Network changed. Reconnect on Base Sepolia.");
      updateButtons();
    });
  }

  updateButtons();
  if (addressInput.value) {
    loadCollection().catch((error) => {
      collection = null;
      collectionStats.textContent = "Collection not loaded.";
      setCollectionStatus(errorText(error));
      updateButtons();
    });
  }
}
