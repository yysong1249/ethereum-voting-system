import { useEffect, useState } from "react";
import { useWallet } from "./hooks/useWallet";
import { useContract } from "./hooks/useContract";
import "./App.css";

function Header({ wallet }) {
  return (
    <header className="header">
      <div className="header-left">
        <span className="logo">⛓ EVS</span>
        <span className="logo-sub">Ethereum Voting System</span>
      </div>

      <div className="header-right">
        {wallet.isConnected ? (
          <div className="wallet-info">
            <span className="wallet-dot" />
            <span className="wallet-address">
              {wallet.shortAddress}
            </span>

            <button
              className="btn btn-ghost"
              onClick={wallet.disconnectWallet}
            >
              연결 해제
            </button>
          </div>
        ) : (
          <button
            className="btn btn-primary"
            onClick={wallet.connectWallet}
            disabled={wallet.loading}
          >
            {wallet.loading ? "연결 중..." : "🦊 지갑 연결"}
          </button>
        )}
      </div>
    </header>
  );
}

function CandidateCard({
  candidate,
  selected,
  onSelect,
  hasVoted,
  onVote,
  txLoading,
  totalVotes,
}) {
  const percent =
    totalVotes > 0
      ? Math.round((candidate.voteCount / totalVotes) * 100)
      : 0;

  const isSelected = selected === candidate.id;

  return (
    <div
      className={`candidate-card ${
        isSelected ? "selected" : ""
      } ${hasVoted ? "voted-state" : ""}`}
      onClick={() => !hasVoted && onSelect(candidate.id)}
    >
      <div className="candidate-name">
        {candidate.name}
      </div>

      <div className="vote-count">
        {candidate.voteCount.toLocaleString()} 표
      </div>

      <div className="progress-bar-bg">
        <div
          className="progress-bar-fill"
          style={{ width: `${percent}%` }}
        />
      </div>

      <div className="percent-label">
        {percent}%
      </div>

      {!hasVoted && isSelected && (
        <button
          className="btn btn-vote"
          onClick={(e) => {
            e.stopPropagation();
            onVote(candidate.id);
          }}
          disabled={txLoading}
        >
          {txLoading
            ? "처리 중..."
            : `✅ ${candidate.name}에게 투표`}
        </button>
      )}
    </div>
  );
}

function CandidateList({
  candidates,
  hasVoted,
  castVote,
  txLoading,
  isConnected,
}) {
  const [selected, setSelected] = useState(null);

  const totalVotes = candidates.reduce(
    (acc, c) => acc + c.voteCount,
    0
  );

  if (candidates.length === 0) {
    return (
      <div className="empty-state">
        <p>등록된 후보가 없습니다.</p>
      </div>
    );
  }

  return (
    <section className="section">
      <h2 className="section-title">
        후보 목록
      </h2>

      {!isConnected && (
        <div className="notice">
          💡 투표하려면 상단에서 MetaMask 지갑을 연결해주세요.
        </div>
      )}

      {hasVoted && (
        <div className="notice success">
          ✅ 이미 투표하셨습니다. 아래에서 실시간 결과를 확인하세요.
        </div>
      )}

      <div className="candidate-grid">
        {candidates.map((c) => (
          <CandidateCard
            key={c.id}
            candidate={c}
            selected={selected}
            onSelect={setSelected}
            hasVoted={hasVoted}
            onVote={castVote}
            txLoading={txLoading}
            totalVotes={totalVotes}
          />
        ))}
      </div>

      <div className="total-votes">
        총 투표 수:
        <strong>
          {" "}
          {totalVotes.toLocaleString()}
        </strong>
        표
      </div>
    </section>
  );
}

function ResultChart({ candidates }) {
  const totalVotes = candidates.reduce(
    (acc, c) => acc + c.voteCount,
    0
  );

  const sorted = [...candidates].sort(
    (a, b) => b.voteCount - a.voteCount
  );

  if (totalVotes === 0) return null;

  const winner = sorted[0];

  return (
    <section className="section">
      <h2 className="section-title">
        📊 실시간 결과
      </h2>

      {winner && winner.voteCount > 0 && (
        <div className="winner-banner">
          👑 현재 1위:
          <strong> {winner.name}</strong>
          ({winner.voteCount}표)
        </div>
      )}

      <div className="chart">
        {sorted.map((c, i) => {
          const percent = Math.round(
            (c.voteCount / totalVotes) * 100
          );

          return (
            <div
              key={c.id}
              className={`chart-row ${
                i === 0 ? "leader" : ""
              }`}
            >
              <div className="chart-label">
                {i === 0 && "👑 "}
                {c.name}
              </div>

              <div className="chart-bar-wrap">
                <div
                  className="chart-bar"
                  style={{ width: `${percent}%` }}
                />
              </div>

              <div className="chart-value">
                {c.voteCount}표 ({percent}%)
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Toast({
  error,
  success,
  onClearError,
  onClearSuccess,
}) {
  return (
    <>
      {error && (
        <div
          className="toast toast-error"
          onClick={onClearError}
        >
          ❌ {error}
        </div>
      )}

      {success && (
        <div
          className="toast toast-success"
          onClick={onClearSuccess}
        >
          ✅ {success}
        </div>
      )}
    </>
  );
}

export default function App() {
  const wallet = useWallet();

  const contract = useContract(
    wallet.signer,
    wallet.account
  );

  return (
    <div className="app">
      <Header wallet={wallet} />

      <main className="main">
        {wallet.error && (
          <div className="toast toast-error">
            {wallet.error}
          </div>
        )}

        {!window.ethereum && (
          <div className="notice warning">
            ⚠️ MetaMask가 감지되지 않습니다.
            <a
              href="https://metamask.io"
              target="_blank"
              rel="noreferrer"
            >
              여기서 설치
            </a>
            하세요.
          </div>
        )}

        <div className="status-banner">
          <h1 className="voting-title">
            🗳 학교 앞 최고의 술집은?
          </h1>

          <div
            className={`status-badge ${
              contract.votingActive
                ? "active"
                : "ended"
            }`}
          >
            {contract.votingActive
              ? "🟢 투표 진행 중"
              : "🔴 투표 종료"}
          </div>
        </div>

        {/* 관리자 전용 버튼 */}
        {contract.isOwner && (
          <div
            style={{
              display: "flex",
              gap: "10px",
              marginBottom: "20px",
            }}
          >
            {!contract.votingActive ? (
              <button
                className="btn btn-primary"
                onClick={contract.startVoting}
                disabled={contract.txLoading}
              >
                {contract.txLoading? "처리 중..." : "🚀 투표 시작"}
              </button>
            ) : (
              <button
                className="btn btn-ghost"
                onClick={contract.endVoting}
                disabled={contract.txLoading}
              >
                {contract.txLoading? "처리 중..." : "투표 종료"}
              </button>
            )}
          </div>
        )}

        {contract.loading && (
          <div className="loading-state">
            ⏳ 블록체인에서 데이터를 불러오는 중...
          </div>
        )}

        {!contract.loading && (
          <CandidateList
            candidates={contract.candidates}
            hasVoted={contract.hasVoted}
            castVote={contract.castVote}
            txLoading={contract.txLoading}
            isConnected={wallet.isConnected}
          />
        )}

        {!contract.loading &&
          contract.candidates.length > 0 && (
            <ResultChart
              candidates={contract.candidates}
            />
          )}
      </main>

      <Toast
        error={contract.error}
        success={contract.success}
        onClearError={() =>
          contract.setError(null)
        }
        onClearSuccess={() =>
          contract.setSuccess(null)
        }
      />
    </div>
  );
}
