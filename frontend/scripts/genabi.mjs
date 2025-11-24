import { execSync } from "child_process";
import * as fs from "fs";
import * as path from "path";

const CONTRACT_NAME = "FundNAV";

// <root>/backend
const rel = "../backend";

// <root>/frontend/abi
const outdir = path.resolve("./abi");

if (!fs.existsSync(outdir)) {
  fs.mkdirSync(outdir);
}

const dir = path.resolve(rel);
const dirname = path.basename(dir);

const line =
  "\n===================================================================\n";

if (!fs.existsSync(dir)) {
  console.error(
    `${line}Unable to locate ${rel}. Expecting <root>/backend${line}`
  );
  process.exit(1);
}

if (!fs.existsSync(outdir)) {
  console.error(`${line}Unable to locate ${outdir}.${line}`);
  process.exit(1);
}

const deploymentsDir = path.join(dir, "deployments");

function readDeployment(chainName, chainId, contractName, optional) {
  const chainDeploymentDir = path.join(deploymentsDir, chainName);

  if (!fs.existsSync(chainDeploymentDir)) {
    if (optional) {
      console.log(`Skipping ${chainName} (${chainId}): deployment directory not found`);
      return undefined;
    }
    console.warn(
      `${line}Unable to locate '${chainDeploymentDir}' directory.\n\n1. Goto '${dirname}' directory\n2. Run 'npx hardhat deploy --network ${chainName}'.${line}`
    );
    return undefined;
  }

  const jsonPath = path.join(chainDeploymentDir, `${contractName}.json`);
  if (!fs.existsSync(jsonPath)) {
    if (optional) {
      console.log(`Skipping ${chainName} (${chainId}): contract ${contractName} not deployed`);
      return undefined;
    }
    console.error(`${line}Contract ${contractName} not deployed on ${chainName}${line}`);
    return undefined;
  }

  const jsonString = fs.readFileSync(jsonPath, "utf-8");
  const obj = JSON.parse(jsonString);
  obj.chainId = chainId;
  console.log(`Found deployment on ${chainName} (${chainId}): ${obj.address}`);

  return obj;
}

// Auto deployed on localhost (optional)
const deployLocalhost = readDeployment("localhost", 31337, CONTRACT_NAME, true /* optional */);

// Sepolia deployment (optional)
const deploySepolia = readDeployment("sepolia", 11155111, CONTRACT_NAME, true /* optional */);

// Get ABI from any available deployment
const deploy = deployLocalhost || deploySepolia;

if (!deploy) {
  console.error(
    `${line}No deployment found. Please deploy the contract first.\n\nTo deploy:\n1. Goto '${dirname}' directory\n2. Run 'npx hardhat deploy --network sepolia' or 'npx hardhat deploy --network localhost'${line}`
  );
  process.exit(1);
}

// Verify ABI consistency if both deployments exist
if (deployLocalhost && deploySepolia) {
  if (
    JSON.stringify(deployLocalhost.abi) !== JSON.stringify(deploySepolia.abi)
  ) {
    console.warn(
      `${line}Warning: Deployments on localhost and Sepolia have different ABIs. Using ABI from ${deploy === deployLocalhost ? 'localhost' : 'sepolia'}.${line}`
    );
  }
}

const tsCode = `
/*
  This file is auto-generated.
  Command: 'npm run genabi'
*/
export const ${CONTRACT_NAME}ABI = ${JSON.stringify({ abi: deploy.abi }, null, 2)} as const;
\n`;

const sepoliaAddress = deploySepolia?.address || "0x0000000000000000000000000000000000000000";
const localhostAddress = deployLocalhost?.address || "0x0000000000000000000000000000000000000000";

const tsAddresses = `
/*
  This file is auto-generated.
  Command: 'npm run genabi'
*/
export const ${CONTRACT_NAME}Addresses = { 
  "11155111": { address: "${sepoliaAddress}", chainId: 11155111, chainName: "sepolia" },
  "31337": { address: "${localhostAddress}", chainId: 31337, chainName: "localhost" },
};
`;

console.log(`Generated ${path.join(outdir, `${CONTRACT_NAME}ABI.ts`)}`);
console.log(`Generated ${path.join(outdir, `${CONTRACT_NAME}Addresses.ts`)}`);

fs.writeFileSync(path.join(outdir, `${CONTRACT_NAME}ABI.ts`), tsCode, "utf-8");
fs.writeFileSync(
  path.join(outdir, `${CONTRACT_NAME}Addresses.ts`),
  tsAddresses,
  "utf-8"
);

