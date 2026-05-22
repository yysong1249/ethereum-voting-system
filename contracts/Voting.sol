// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract Voting {
    struct Candidate {
        uint256 id;
        string name;
        uint256 voteCount;
    }

    address public owner;
    string public votingTitle;
    bool public votingActive;  

    uint256 public candidatesCount;
    mapping(uint256 => Candidate) public candidates;
    mapping(address => bool) public hasVoted;

    event CandidateAdded(uint256 indexed id, string name);
    event VoteCast(address indexed voter, uint256 indexed candidateId);
    event VotingStarted(uint256 timestamp);   
    event VotingEnded(uint256 timestamp);

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this");
        _;
    }

    modifier onlyActive() {
        require(votingActive, "Voting is not active");
        _;
    }

    constructor(string memory _title) {
        owner = msg.sender;
        votingTitle = _title;
        votingActive = false;  
    }

    function _addCandidate(string memory _name) internal {
        candidatesCount++;
        candidates[candidatesCount] = Candidate(candidatesCount, _name, 0);
        emit CandidateAdded(candidatesCount, _name);
    }

    function addCandidate(string memory _name) external onlyOwner {
        require(!votingActive, "Cannot add while voting is active");
        _addCandidate(_name);
    }

    // 관리자가 투표 시작
    function startVoting() external onlyOwner {
        require(!votingActive, "Voting is already active");
        votingActive = true;
        emit VotingStarted(block.timestamp);
    }

    function vote(uint256 _candidateId) external onlyActive {
        require(!hasVoted[msg.sender], "Already voted");
        require(_candidateId > 0 && _candidateId <= candidatesCount, "Invalid candidate");

        hasVoted[msg.sender] = true;
        candidates[_candidateId].voteCount++;

        emit VoteCast(msg.sender, _candidateId);
    }

    function getCandidate(uint256 _candidateId)
        external view
        returns (uint256 id, string memory name, uint256 voteCount)
    {
        require(_candidateId > 0 && _candidateId <= candidatesCount, "Invalid candidate");
        Candidate memory c = candidates[_candidateId];
        return (c.id, c.name, c.voteCount);
    }

    function getVotes(uint256 _candidateId) external view returns (uint256) {
        require(_candidateId > 0 && _candidateId <= candidatesCount, "Invalid candidate");
        return candidates[_candidateId].voteCount;
    }

    function getVotingStatus() external view returns (bool active) {
        return votingActive;
    }

    function endVoting() external onlyOwner {
        require(votingActive, "Voting already ended");
        votingActive = false;
        emit VotingEnded(block.timestamp);
    }
}