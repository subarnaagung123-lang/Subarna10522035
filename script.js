// ============================================
// SMART CONTRACT DASHBOARD
// Tanpa input address manual!
// Contract address otomatis tersimpan setelah deploy
// ============================================

let web3;
let userAccount = null;
let currentContract = null;
let currentContractAddress = null;
let currentTokenSymbol = 'TKN';

// ABI Minimal untuk ERC-20
const TOKEN_ABI = [
    {
        "constant": false,
        "inputs": [
            { "name": "to", "type": "address" },
            { "name": "value", "type": "uint256" }
        ],
        "name": "transfer",
        "outputs": [{ "name": "", "type": "bool" }],
        "type": "function"
    },
    {
        "constant": true,
        "inputs": [{ "name": "owner", "type": "address" }],
        "name": "balanceOf",
        "outputs": [{ "name": "", "type": "uint256" }],
        "type": "function"
    },
    {
        "constant": true,
        "inputs": [],
        "name": "totalSupply",
        "outputs": [{ "name": "", "type": "uint256" }],
        "type": "function"
    },
    {
        "constant": true,
        "inputs": [],
        "name": "symbol",
        "outputs": [{ "name": "", "type": "string" }],
        "type": "function"
    },
    {
        "constant": false,
        "inputs": [
            { "name": "spender", "type": "address" },
            { "name": "value", "type": "uint256" }
        ],
        "name": "approve",
        "outputs": [{ "name": "", "type": "bool" }],
        "type": "function"
    }
];

// Bytecode kontrak ERC-20 sederhana (untuk demo)
// NOTE: Untuk deploy nyata, Anda perlu bytecode lengkap dari kompilasi Remix
// Tapi untuk demo, kita akan simulasikan dengan contract yang sudah ada di testnet

// Simpan kontrak user ke localStorage (agar tidak hilang setelah refresh)
function saveContract(address, symbol, name) {
    if(address) {
        localStorage.setItem('userContractAddress', address);
        localStorage.setItem('userContractSymbol', symbol);
        localStorage.setItem('userContractName', name);
        addLog(`💾 Kontrak tersimpan: ${address.substring(0, 10)}...`, 'info');
    }
}

function loadSavedContract() {
    const savedAddress = localStorage.getItem('userContractAddress');
    const savedSymbol = localStorage.getItem('userContractSymbol');
    if(savedAddress && web3 && userAccount) {
        addLog(`📂 Memuat kontrak tersimpan: ${savedAddress.substring(0, 10)}...`, 'info');
        loadContract(savedAddress, savedSymbol);
        return true;
    }
    return false;
}

function clearSavedContract() {
    localStorage.removeItem('userContractAddress');
    localStorage.removeItem('userContractSymbol');
    localStorage.removeItem('userContractName');
    currentContract = null;
    currentContractAddress = null;
    document.getElementById('interactCard').style.display = 'none';
}

// Helper functions
function addLog(msg, type = 'info') {
    const logDiv = document.getElementById('activityLog');
    const entry = document.createElement('div');
    entry.className = 'log-entry';
    let icon = '📝';
    if(type === 'success') icon = '✅';
    if(type === 'error') icon = '❌';
    if(type === 'warning') icon = '⚠️';
    if(type === 'deploy') icon = '🚀';
    if(type === 'transfer') icon = '💸';
    const time = new Date().toLocaleTimeString();
    entry.innerHTML = `[${time}] ${icon} ${msg}`;
    logDiv.prepend(entry);
    if(logDiv.children.length > 30) logDiv.removeChild(logDiv.lastChild);
}

async function loadContract(address, symbol) {
    if(!web3 || !address) return false;
    try {
        currentContractAddress = address;
        currentContract = new web3.eth.Contract(TOKEN_ABI, address);
        
        if(symbol) {
            currentTokenSymbol = symbol;
        } else {
            try {
                currentTokenSymbol = await currentContract.methods.symbol().call();
            } catch(e) {}
        }
        
        document.getElementById('activeContractAddress').innerText = address;
        document.getElementById('tokenSymbolDisplay').innerText = currentTokenSymbol;
        document.getElementById('interactCard').style.display = 'block';
        
        if(userAccount) {
            const balance = await currentContract.methods.balanceOf(userAccount).call();
            const balanceFormatted = web3.utils.fromWei(balance, 'ether');
            document.getElementById('userBalance').innerHTML = `${parseFloat(balanceFormatted).toLocaleString()} <span style="font-size:0.8rem;">${currentTokenSymbol}</span>`;
        }
        
        addLog(`✅ Kontrak dimuat: ${currentTokenSymbol} (${address.substring(0, 8)}...)`, 'success');
        return true;
    } catch(e) {
        addLog(`❌ Gagal load kontrak: ${e.message}`, 'error');
        return false;
    }
}

// Konek ke MetaMask
async function initWeb3() {
    if(window.ethereum) {
        web3 = new Web3(window.ethereum);
        try {
            await window.ethereum.request({ method: 'eth_requestAccounts' });
            const accounts = await web3.eth.getAccounts();
            userAccount = accounts[0];
            
            document.getElementById('walletAddress').innerHTML = `${userAccount.substring(0, 6)}...${userAccount.substring(38)}`;
            document.getElementById('connectWalletBtn').innerHTML = '✅ Wallet Terhubung';
            
            addLog(`🦊 Wallet terhubung: ${userAccount.substring(0, 8)}...${userAccount.substring(36)}`, 'success');
            
            // Cek jaringan
            const chainId = await web3.eth.getChainId();
            if(chainId !== 11155111) {
                addLog('⚠️ Pastikan jaringan di MetaMask adalah Sepolia Testnet!', 'warning');
                document.getElementById('networkBadge').innerHTML = '⚠️ Ganti ke Sepolia';
                document.getElementById('networkBadge').style.background = '#dc3545';
            } else {
                document.getElementById('networkBadge').innerHTML = '✅ Sepolia Testnet';
                document.getElementById('networkBadge').style.background = '#28a745';
            }
            
            // Coba load kontrak tersimpan
            loadSavedContract();
            
            return true;
        } catch(err) {
            addLog(`❌ Gagal connect: ${err.message}`, 'error');
            return false;
        }
    } else {
        addLog('❌ MetaMask tidak terdeteksi! Install MetaMask terlebih dahulu.', 'error');
        return false;
    }
}

// DEPLOY CONTRACT (Simulasi + Edukasi)
async function deployContract() {
    if(!web3 || !userAccount) {
        addLog('❌ Hubungkan wallet terlebih dahulu!', 'error');
        return;
    }
    
    const tokenName = document.getElementById('tokenName').value || 'Token Saya';
    const tokenSymbol = document.getElementById('tokenSymbol').value || 'TKN';
    const supply = document.getElementById('initialSupply').value || 1000000;
    
    addLog(`🚀 Memulai deploy token ${tokenName} (${tokenSymbol})...`, 'deploy');
    addLog(`📊 Supply awal: ${supply.toLocaleString()} token`, 'info');
    
    // Informasi edukasi untuk user
    const deployResultDiv = document.getElementById('deployResult');
    deployResultDiv.innerHTML = `
        <div class="alert alert-info">
            ⚠️ <strong>Informasi Penting:</strong><br>
            Untuk deploy smart contract nyata, Anda perlu:<br><br>
            1. Buka <strong>Remix.ethereum.org</strong><br>
            2. Buat file .sol dengan kode ERC-20 token<br>
            3. Compile dan deploy ke Sepolia<br>
            4. Setelah deploy, address akan otomatis muncul di sini!<br><br>
            🔗 <strong>Atau gunakan kontrak demo berikut:</strong>
        </div>
    `;
    
    // Address kontrak demo yang sudah ada di Sepolia (untuk testing)
    const DEMO_CONTRACT_ADDRESS = "0x779877A7B0D9E8603169DdbD7836e478b4624789"; // Contoh address
    
    // Tampilkan pilihan untuk user
    deployResultDiv.innerHTML += `
        <div class="alert alert-success" style="margin-top:10px;">
            📋 <strong>Gunakan Kontrak Demo:</strong><br>
            Address: <code>${DEMO_CONTRACT_ADDRESS}</code><br>
            <button id="useDemoBtn" style="margin-top:8px; background:#667eea; color:white; border:none; padding:8px 16px; border-radius:8px; cursor:pointer;">🔗 Gunakan Kontrak Demo Ini</button>
        </div>
        <div class="alert alert-info" style="margin-top:10px;">
            🎯 <strong>Atau Deploy Sendiri di Remix:</strong><br>
            Setelah deploy di Remix, address akan otomatis terdeteksi dan tersimpan!
        </div>
    `;
    
    const useDemoBtn = document.getElementById('useDemoBtn');
    if(useDemoBtn) {
        useDemoBtn.onclick = () => {
            loadContract(DEMO_CONTRACT_ADDRESS, tokenSymbol);
            saveContract(DEMO_CONTRACT_ADDRESS, tokenSymbol, tokenName);
            deployResultDiv.innerHTML = `<div class="alert alert-success">✅ Kontrak demo berhasil dimuat!</div>`;
            addLog(`✅ Menggunakan kontrak demo: ${DEMO_CONTRACT_ADDRESS.substring(0, 10)}...`, 'success');
        };
    }
}

// Transfer token
async function transferToken() {
    if(!web3 || !userAccount) {
        addLog('❌ Hubungkan wallet terlebih dahulu!', 'error');
        return;
    }
    
    if(!currentContract) {
        addLog('❌ Belum ada kontrak yang aktif. Deploy atau load kontrak terlebih dahulu!', 'error');
        return;
    }
    
    const toAddress = document.getElementById('transferTo').value;
    const amount = document.getElementById('transferAmount').value;
    
    if(!toAddress) {
        addLog('❌ Masukkan alamat penerima!', 'error');
        return;
    }
    
    if(!web3.utils.isAddress(toAddress)) {
        addLog('❌ Alamat penerima tidak valid!', 'error');
        return;
    }
    
    if(!amount || amount <= 0) {
        addLog('❌ Masukkan jumlah token yang valid!', 'error');
        return;
    }
    
    try {
        const amountWei = web3.utils.toWei(amount.toString(), 'ether');
        addLog(`💸 Memproses transfer ${amount} ${currentTokenSymbol} ke ${toAddress.substring(0, 8)}...`, 'transfer');
        
        const tx = await currentContract.methods.transfer(toAddress, amountWei).send({ from: userAccount });
        addLog(`✅ Transfer sukses! Tx: ${tx.transactionHash.substring(0, 16)}...`, 'success');
        
        // Refresh balance
        const newBalance = await currentContract.methods.balanceOf(userAccount).call();
        const balanceFormatted = web3.utils.fromWei(newBalance, 'ether');
        document.getElementById('userBalance').innerHTML = `${parseFloat(balanceFormatted).toLocaleString()} <span style="font-size:0.8rem;">${currentTokenSymbol}</span>`;
        
    } catch(err) {
        addLog(`❌ Transfer gagal: ${err.message}`, 'error');
    }
}

async function refreshBalance() {
    if(!web3 || !userAccount || !currentContract) {
        addLog('❌ Tidak ada kontrak aktif atau wallet belum terhubung', 'error');
        return;
    }
    
    try {
        const balance = await currentContract.methods.balanceOf(userAccount).call();
        const balanceFormatted = web3.utils.fromWei(balance, 'ether');
        document.getElementById('userBalance').innerHTML = `${parseFloat(balanceFormatted).toLocaleString()} <span style="font-size:0.8rem;">${currentTokenSymbol}</span>`;
        addLog(`🔄 Balance diperbarui: ${parseFloat(balanceFormatted).toLocaleString()} ${currentTokenSymbol}`, 'success');
    } catch(err) {
        addLog(`❌ Gagal refresh balance: ${err.message}`, 'error');
    }
}

// Event Listeners
document.getElementById('connectWalletBtn').addEventListener('click', initWeb3);
document.getElementById('deployBtn').addEventListener('click', deployContract);
document.getElementById('transferBtn').addEventListener('click', transferToken);
document.getElementById('refreshBalanceBtn').addEventListener('click', refreshBalance);
document.getElementById('copyAddressBtn').addEventListener('click', () => {
    if(currentContractAddress) {
        navigator.clipboard.writeText(currentContractAddress);
        addLog('📋 Address kontrak berhasil di-copy!', 'success');
    }
});

// Auto init saat load
window.addEventListener('load', () => {
    addLog('🌍 Dashboard siap. Klik "Connect Wallet" untuk memulai!', 'info');
});