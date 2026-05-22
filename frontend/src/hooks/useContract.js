import { useState, useEffect, useCallback } from "react";
import { Contract, BrowserProvider, JsonRpcProvider } from "ethers";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "../utils/contractConfig";

export function useContract(signer, account) {
  const [candidates, setCandidates] = useState([]);
  const [votingTitle, setVotingTitle] = useState("");
  const [votingActive, setVotingActive] = useState(false);
  const [hasVoted, setHasVoted] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [loading, setLoading] = useState(false);
  const [txLoading, setTxLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // 읽기 전용 provider (지갑 없이도 데이터 조회)
  const getReadContract = useCallback(() => {
    try {
      const provider = new JsonRpcProvider("https://ethereum-sepolia-rpc.publicnode.com");
      return new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
    } catch {
      return null;
    }
  }, []);

  // 쓰기 가능 contract (지갑 연결 시)
  const getWriteContract = useCallback(() => {
    if (!signer) return null;
    try {
      return new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
    } catch {
      return null;
    }
  }, [signer]);

  const loadData = useCallback(async () => {
    const contract = getReadContract();
    if (!contract) return;
    try {
      setLoading(true);
      setError(null);

      const title = await contract.votingTitle();
      setVotingTitle(title);

      const active = await contract.votingActive();
      setVotingActive(active);

      const count = await contract.candidatesCount();
      const list = [];
      for (let i = 1; i <= Number(count); i++) {
        const [id, name, voteCount] = await contract.getCandidate(i);
        list.push({ id: Number(id), name, voteCount: Number(voteCount) });
      }
      setCandidates(list);

      console.log("=================================");
      console.log("📍 loadData 실행됨");
      console.log("📍 account 값:", account);
      console.log("📍 account 타입:", typeof account);
      console.log("=================================");


      if (account) {
        const voted = await contract.hasVoted(account);
        setHasVoted(voted);
        const owner = await contract.owner();
        console.log("OWNER:", owner);
        console.log("ACCOUNT:", account);
        setIsOwner(owner.toLowerCase() === account.toLowerCase());
      }
    } catch (err) {
      setError("데이터 로드 실패: " + err.message);
    } finally {
      setLoading(false);
    }
  }, [getReadContract, account]);

  // 페이지 로드 시 바로 데이터 조회
  useEffect(() => {
    loadData();
  }, [loadData]);

  const castVote = useCallback(async (candidateId) => {
  console.log("🗳 castVote 호출됨, candidateId:", candidateId);
  const contract = getWriteContract();
  if (!contract) { 
    console.error("❌ contract가 없음");
    setError("지갑을 먼저 연결해주세요."); 
    return; 
  }
  try {
    setTxLoading(true);
    setError(null);
    setSuccess(null);
    console.log("📤 트랜잭션 전송 중...");
    const tx = await contract.vote(candidateId);
    console.log("⏳ 트랜잭션 해시:", tx.hash);
    const receipt = await tx.wait();
    console.log("✅ 트랜잭션 완료:", receipt);
    setSuccess("투표 완료!");
    await loadData();
    console.log("🔄 데이터 다시 로드 완료");
  } catch (err) {
    console.error("❌ 투표 에러:", err);
    const msg = err?.reason || err?.data?.message || err.message;
    if (msg.includes("Already voted")) setError("이미 투표하셨습니다.");
    else if (msg.includes("not active")) setError("투표가 종료되었습니다.");
    else setError("투표 실패: " + msg);
  } finally {
    setTxLoading(false);
  }
}, [getWriteContract, loadData]);

  const startVoting = useCallback(async () => {
    const contract = getWriteContract();

    if (!contract) return;

    try {
      setTxLoading(true);

      const tx = await contract.startVoting();

      await tx.wait();

      setSuccess("투표가 시작되었습니다.");

      setVotingActive(true);

      await loadData();
    } catch (err) {
      setError("시작 실패: " + (err?.reason || err.message));
    } finally {
      setTxLoading(false);
    }
  }, [getWriteContract, loadData]);

  const endVoting = useCallback(async () => {
    const contract = getWriteContract();
    if (!contract) return;
    try {
      setTxLoading(true);
      const tx = await contract.endVoting();
      await tx.wait();
      setSuccess("투표가 종료되었습니다.");
      setVotingActive(false);
      await loadData();
    } catch (err) {
      setError("종료 실패: " + (err?.reason || err.message));
    } finally {
      setTxLoading(false);
    }
  }, [getWriteContract, loadData]);

  return {
    candidates, votingTitle, votingActive,
    hasVoted, isOwner, loading, txLoading,
    error, success, setError, setSuccess,
    castVote, startVoting, endVoting, reload: loadData,
  };
}