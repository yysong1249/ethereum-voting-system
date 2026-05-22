import { useState, useEffect, useCallback } from "react";
import { BrowserProvider } from "ethers";

export function useWallet() {
  const [account, setAccount] = useState(null);       // 연결된 지갑 주소
  const [provider, setProvider] = useState(null);     // ethers provider
  const [signer, setSigner] = useState(null);         // 서명자
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  // MetaMask 계정 변경 감지
  useEffect(() => {
    if (!window.ethereum) return;

    const handleAccountsChanged = (accounts) => {
      if (accounts.length === 0) {
        // 지갑 연결 해제
        setAccount(null);
        setProvider(null);
        setSigner(null);
      } else {
        setAccount(accounts[0]);
      }
    };

    const handleChainChanged = () => {
      // 네트워크 변경 시 페이지 새로고침
      window.location.reload();
    };

    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", handleChainChanged);

    return () => {
      window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
      window.ethereum.removeListener("chainChanged", handleChainChanged);
    };
  }, []);

  // 지갑 연결
  const connectWallet = useCallback(async () => {
    if (!window.ethereum) {
      setError("MetaMask가 설치되어 있지 않습니다. https://metamask.io 에서 설치해주세요.");
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const _provider = new BrowserProvider(window.ethereum);
      await _provider.send("eth_requestAccounts", []);
      const _signer = await _provider.getSigner();
      const _account = await _signer.getAddress();

      setProvider(_provider);
      setSigner(_signer);
      setAccount(_account);
    } catch (err) {
      if (err.code === 4001) {
        setError("지갑 연결을 취소하셨습니다.");
      } else {
        setError("지갑 연결 중 오류가 발생했습니다: " + err.message);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // 지갑 연결 해제 (MetaMask는 실제 disconnect API 없음 — 상태만 초기화)
  const disconnectWallet = useCallback(() => {
    setAccount(null);
    setProvider(null);
    setSigner(null);
  }, []);

  // 주소 축약 표시: 0x1234...abcd
  const shortAddress = account
    ? `${account.slice(0, 6)}...${account.slice(-4)}`
    : null;

  return {
    account,
    provider,
    signer,
    error,
    loading,
    shortAddress,
    connectWallet,
    disconnectWallet,
    isConnected: !!account,
  };
}
