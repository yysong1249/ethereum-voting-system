const hre = require("hardhat");

async function main() {
  const Voting = await hre.ethers.getContractFactory("Voting");
  
  const voting = await Voting.deploy("학교 앞 최고의 술집은?");
  await voting.waitForDeployment();
  
  const address = await voting.getAddress();
  console.log("✅ Voting 컨트랙트 배포 완료:", address);

  const candidates = [
    "동막골",
    "역전할머니맥주",
    "치킨 플러스",
    "청년피자",
    "호아성",
    "온결",
    "태주",
    "촌댁",
    "호랑",
    "평화"
  ];

  console.log("\n👥 후보 등록 시작...");
  for (const name of candidates) {
    const tx = await voting.addCandidate(name);
    await tx.wait();
    console.log(`  ✓ ${name} 등록됨`);
  }

  console.log("\n🎉 모든 설정 완료!");
  console.log("📋 컨트랙트 주소를 frontend/src/utils/contractConfig.js에 복사하세요:");
  console.log(`   ${address}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
