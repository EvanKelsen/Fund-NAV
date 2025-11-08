import { DeployFunction } from "hardhat-deploy/types";
import { HardhatRuntimeEnvironment } from "hardhat/types";

const func: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const { deploy } = hre.deployments;

  // Deploy FundNAV contract with deployer as the fund manager
  const deployedFundNAV = await deploy("FundNAV", {
    from: deployer,
    args: [deployer], // deployer is the fund manager
    log: true,
  });

  console.log(`FundNAV contract deployed at: ${deployedFundNAV.address}`);
  console.log(`Fund Manager: ${deployer}`);
};
export default func;
func.id = "deploy_fundNAV"; // id required to prevent reexecution
func.tags = ["FundNAV"];

