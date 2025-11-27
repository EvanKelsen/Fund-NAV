"use client";

import { ethers } from "ethers";
import {
  RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { FhevmInstance } from "@/fhevm/fhevmTypes";
import { FhevmDecryptionSignature } from "@/fhevm/FhevmDecryptionSignature";
import { GenericStringStorage } from "@/fhevm/GenericStringStorage";

import { FundNAVAddresses } from "@/abi/FundNAVAddresses";
import { FundNAVABI } from "@/abi/FundNAVABI";

export type ClearValueType = {
  handle: string;
  clear: string | bigint | boolean;
};

type FundNAVInfoType = {
  abi: typeof FundNAVABI.abi;
  address?: `0x${string}`;
  chainId?: number;
  chainName?: string;
};

function getFundNAVByChainId(
  chainId: number | undefined
): FundNAVInfoType {
  if (!chainId) {
    return { abi: FundNAVABI.abi };
  }

  const entry =
    FundNAVAddresses[chainId.toString() as keyof typeof FundNAVAddresses];

  if (!entry || !("address" in entry) || entry.address === ethers.ZeroAddress) {
    return { abi: FundNAVABI.abi, chainId };
  }

  return {
    address: entry?.address as `0x${string}` | undefined,
    chainId: entry?.chainId ?? chainId,
    chainName: entry?.chainName,
    abi: FundNAVABI.abi,
  };
}

export const useFundNAV = (parameters: {
  instance: FhevmInstance | undefined;
  fhevmDecryptionSignatureStorage: GenericStringStorage;
  eip1193Provider: ethers.Eip1193Provider | undefined;
  chainId: number | undefined;
  ethersSigner: ethers.JsonRpcSigner | undefined;
  ethersReadonlyProvider: ethers.ContractRunner | undefined;
  sameChain: RefObject<(chainId: number | undefined) => boolean>;
  sameSigner: RefObject<
    (ethersSigner: ethers.JsonRpcSigner | undefined) => boolean
  >;
}) => {
  const {
    instance,
    fhevmDecryptionSignatureStorage,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
  } = parameters;

  // States
  const [shareHandle, setShareHandle] = useState<string | undefined>(undefined);
  const [navHandle, setNavHandle] = useState<string | undefined>(undefined);
  const [thresholdHandle, setThresholdHandle] = useState<string | undefined>(undefined);
  const [valueHandle, setValueHandle] = useState<string | undefined>(undefined);
  const [eligibilityHandle, setEligibilityHandle] = useState<string | undefined>(undefined);
  
  const [clearShare, setClearShare] = useState<ClearValueType | undefined>(undefined);
  const [clearNav, setClearNav] = useState<ClearValueType | undefined>(undefined);
  const [clearThreshold, setClearThreshold] = useState<ClearValueType | undefined>(undefined);
  const [clearValue, setClearValue] = useState<ClearValueType | undefined>(undefined);
  const [clearEligibility, setClearEligibility] = useState<ClearValueType | undefined>(undefined);
  
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isDecrypting, setIsDecrypting] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [message, setMessage] = useState<string>("");
  const [isFundManager, setIsFundManager] = useState<boolean>(false);

  const fundNAVRef = useRef<FundNAVInfoType | undefined>(undefined);
  const isRefreshingRef = useRef<boolean>(isRefreshing);
  const isDecryptingRef = useRef<boolean>(isDecrypting);
  const isSubmittingRef = useRef<boolean>(isSubmitting);
  const clearShareRef = useRef<ClearValueType>(undefined);
  const clearNavRef = useRef<ClearValueType>(undefined);
  const clearThresholdRef = useRef<ClearValueType>(undefined);
  const clearValueRef = useRef<ClearValueType>(undefined);
  const clearEligibilityRef = useRef<ClearValueType>(undefined);

  const fundNAV = useMemo(() => {
    const c = getFundNAVByChainId(chainId);
    fundNAVRef.current = c;
    // Only show error message if chainId is defined and no address is configured
    if (chainId !== undefined && !c.address) {
      setMessage(`FundNAV deployment not found for chainId=${chainId}.`);
    } else if (chainId === undefined || c.address) {
      // Clear message if chainId is undefined or address exists
      setMessage("");
    }
    return c;
  }, [chainId]);

  const isDeployed = useMemo(() => {
    if (!fundNAV) {
      return undefined;
    }
    return Boolean(fundNAV.address) && fundNAV.address !== ethers.ZeroAddress;
  }, [fundNAV]);

  // Refresh handles
  const refreshHandles = useCallback(() => {
    if (isRefreshingRef.current) return;

    if (!fundNAVRef.current?.address || !ethersReadonlyProvider || !ethersSigner) {
      setShareHandle(undefined);
      setNavHandle(undefined);
      setThresholdHandle(undefined);
      setValueHandle(undefined);
      setEligibilityHandle(undefined);
      return;
    }

    isRefreshingRef.current = true;
    setIsRefreshing(true);

    const thisChainId = fundNAVRef.current.chainId;
    const thisAddress = fundNAVRef.current.address;
    const userAddress = ethersSigner.address;

    const contract = new ethers.Contract(
      thisAddress!,
      fundNAVRef.current.abi,
      ethersReadonlyProvider
    );

    Promise.all([
      contract.getShare(userAddress).catch(() => ethers.ZeroHash),
      contract.getNAV().catch(() => ethers.ZeroHash),
      contract.getThreshold().catch(() => ethers.ZeroHash),
      contract.getValue(userAddress).catch(() => ethers.ZeroHash),
      contract.getRedemptionEligibility(userAddress).catch(() => ethers.ZeroHash),
    ])
      .then(([share, nav, threshold, value, eligibility]) => {
        if (
          sameChain.current(thisChainId) &&
          thisAddress === fundNAVRef.current?.address
        ) {
          setShareHandle(share);
          setNavHandle(nav);
          setThresholdHandle(threshold);
          setValueHandle(value);
          setEligibilityHandle(eligibility);
        }
        isRefreshingRef.current = false;
        setIsRefreshing(false);
      })
      .catch((e) => {
        setMessage("Failed to refresh handles: " + e);
        isRefreshingRef.current = false;
        setIsRefreshing(false);
      });
  }, [ethersReadonlyProvider, ethersSigner, sameChain]);

  useEffect(() => {
    refreshHandles();
  }, [refreshHandles]);

  // Check if current wallet is fund manager
  useEffect(() => {
    const checkFundManager = async () => {
      if (!fundNAV.address || !ethersReadonlyProvider || !ethersSigner) {
        setIsFundManager(false);
        return;
      }

      try {
        const contract = new ethers.Contract(
          fundNAV.address,
          fundNAV.abi,
          ethersReadonlyProvider
        );
        const managerAddress = await contract.fundManager();
        setIsFundManager(managerAddress.toLowerCase() === ethersSigner.address.toLowerCase());
      } catch (error) {
        setIsFundManager(false);
      }
    };

    checkFundManager();
  }, [fundNAV.address, fundNAV.abi, ethersReadonlyProvider, ethersSigner]);

  // Submit encrypted share
  const submitShare = useCallback(
    (shareValue: number) => {
      if (isSubmittingRef.current || isRefreshingRef.current) return;
      if (!fundNAV.address || !instance || !ethersSigner) return;

      const thisChainId = chainId;
      const thisAddress = fundNAV.address;
      const thisEthersSigner = ethersSigner;

      isSubmittingRef.current = true;
      setIsSubmitting(true);
      setMessage(`Submitting share: ${shareValue}...`);

      const run = async () => {
        await new Promise((resolve) => setTimeout(resolve, 100));

        const isStale = () =>
          thisAddress !== fundNAVRef.current?.address ||
          !sameChain.current(thisChainId) ||
          !sameSigner.current(thisEthersSigner);

        try {
          const input = instance.createEncryptedInput(
            thisAddress,
            thisEthersSigner.address
          );
          input.add32(shareValue);

          const enc = await input.encrypt();

          if (isStale()) {
            setMessage("Ignore submit share");
            return;
          }

          const contract = new ethers.Contract(
            thisAddress,
            fundNAV.abi,
            thisEthersSigner
          );

          const tx = await contract.submitShare(enc.handles[0], enc.inputProof);
          setMessage(`Waiting for tx: ${tx.hash}...`);

          const receipt = await tx.wait();
          setMessage(`Share submitted! Status: ${receipt?.status}`);

          if (isStale()) return;
          refreshHandles();
        } catch (error: any) {
          setMessage(`Submit share failed: ${error.message}`);
        } finally {
          isSubmittingRef.current = false;
          setIsSubmitting(false);
        }
      };

      run();
    },
    [ethersSigner, fundNAV.address, fundNAV.abi, instance, chainId, refreshHandles, sameChain, sameSigner]
  );

  // Update NAV (manager only)
  const updateNAV = useCallback(
    (navValue: number) => {
      if (isSubmittingRef.current || isRefreshingRef.current) return;
      if (!fundNAV.address || !instance || !ethersSigner) return;

      const thisChainId = chainId;
      const thisAddress = fundNAV.address;
      const thisEthersSigner = ethersSigner;

      isSubmittingRef.current = true;
      setIsSubmitting(true);
      setMessage(`Updating NAV: ${navValue}...`);

      const run = async () => {
        await new Promise((resolve) => setTimeout(resolve, 100));

        const isStale = () =>
          thisAddress !== fundNAVRef.current?.address ||
          !sameChain.current(thisChainId) ||
          !sameSigner.current(thisEthersSigner);

        try {
          const input = instance.createEncryptedInput(
            thisAddress,
            thisEthersSigner.address
          );
          input.add32(navValue);

          const enc = await input.encrypt();

          if (isStale()) return;

          const contract = new ethers.Contract(
            thisAddress,
            fundNAV.abi,
            thisEthersSigner
          );

          const tx = await contract.updateNAV(enc.handles[0], enc.inputProof);
          setMessage(`Waiting for tx: ${tx.hash}...`);

          const receipt = await tx.wait();
          setMessage(`NAV updated! Status: ${receipt?.status}`);

          if (isStale()) return;
          refreshHandles();
        } catch (error: any) {
          setMessage(`Update NAV failed: ${error.message}`);
        } finally {
          isSubmittingRef.current = false;
          setIsSubmitting(false);
        }
      };

      run();
    },
    [ethersSigner, fundNAV.address, fundNAV.abi, instance, chainId, refreshHandles, sameChain, sameSigner]
  );

  // Set threshold (manager only)
  const setThreshold = useCallback(
    (thresholdValue: number) => {
      if (isSubmittingRef.current || isRefreshingRef.current) return;
      if (!fundNAV.address || !instance || !ethersSigner) return;

      const thisChainId = chainId;
      const thisAddress = fundNAV.address;
      const thisEthersSigner = ethersSigner;

      isSubmittingRef.current = true;
      setIsSubmitting(true);
      setMessage(`Setting threshold: ${thresholdValue}...`);

      const run = async () => {
        await new Promise((resolve) => setTimeout(resolve, 100));

        const isStale = () =>
          thisAddress !== fundNAVRef.current?.address ||
          !sameChain.current(thisChainId) ||
          !sameSigner.current(thisEthersSigner);

        try {
          const input = instance.createEncryptedInput(
            thisAddress,
            thisEthersSigner.address
          );
          input.add32(thresholdValue);

          const enc = await input.encrypt();

          if (isStale()) return;

          const contract = new ethers.Contract(
            thisAddress,
            fundNAV.abi,
            thisEthersSigner
          );

          const tx = await contract.setThreshold(enc.handles[0], enc.inputProof);
          setMessage(`Waiting for tx: ${tx.hash}...`);

          const receipt = await tx.wait();
          setMessage(`Threshold set! Status: ${receipt?.status}`);

          if (isStale()) return;
          refreshHandles();
        } catch (error: any) {
          setMessage(`Set threshold failed: ${error.message}`);
        } finally {
          isSubmittingRef.current = false;
          setIsSubmitting(false);
        }
      };

      run();
    },
    [ethersSigner, fundNAV.address, fundNAV.abi, instance, chainId, refreshHandles, sameChain, sameSigner]
  );

  // Calculate value
  const calculateValue = useCallback(async () => {
    if (isSubmittingRef.current) return;
    if (!fundNAV.address || !ethersSigner) return;

    const thisChainId = chainId;
    const thisAddress = fundNAV.address;
    const thisEthersSigner = ethersSigner;

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setMessage("Calculating value...");

    try {
      const contract = new ethers.Contract(
        thisAddress,
        fundNAV.abi,
        thisEthersSigner
      );

      const tx = await contract.calculateValue(thisEthersSigner.address);
      setMessage(`Waiting for tx: ${tx.hash}...`);

      const receipt = await tx.wait();
      setMessage(`Value calculated! Status: ${receipt?.status}`);

      if (
        sameChain.current(thisChainId) &&
        thisAddress === fundNAVRef.current?.address
      ) {
        refreshHandles();
      }
    } catch (error: any) {
      setMessage(`Calculate value failed: ${error.message}`);
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  }, [ethersSigner, fundNAV.address, fundNAV.abi, chainId, refreshHandles, sameChain]);

  // Check redemption
  const checkRedemption = useCallback(async () => {
    if (isSubmittingRef.current) return;
    if (!fundNAV.address || !ethersSigner) return;

    const thisChainId = chainId;
    const thisAddress = fundNAV.address;
    const thisEthersSigner = ethersSigner;

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setMessage("Checking redemption eligibility...");

    try {
      const contract = new ethers.Contract(
        thisAddress,
        fundNAV.abi,
        thisEthersSigner
      );

      const tx = await contract.checkRedemption(thisEthersSigner.address);
      setMessage(`Waiting for tx: ${tx.hash}...`);

      const receipt = await tx.wait();
      setMessage(`Redemption checked! Status: ${receipt?.status}`);

      if (
        sameChain.current(thisChainId) &&
        thisAddress === fundNAVRef.current?.address
      ) {
        refreshHandles();
      }
    } catch (error: any) {
      setMessage(`Check redemption failed: ${error.message}`);
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  }, [ethersSigner, fundNAV.address, fundNAV.abi, chainId, refreshHandles, sameChain]);

  // Redeem
  const redeem = useCallback(async () => {
    if (isSubmittingRef.current) return;
    if (!fundNAV.address || !ethersSigner) return;

    const thisChainId = chainId;
    const thisAddress = fundNAV.address;
    const thisEthersSigner = ethersSigner;

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setMessage("Executing redemption...");

    try {
      const contract = new ethers.Contract(
        thisAddress,
        fundNAV.abi,
        thisEthersSigner
      );

      const tx = await contract.redeem();
      setMessage(`Waiting for tx: ${tx.hash}...`);

      const receipt = await tx.wait();
      setMessage(`Redemption executed! Status: ${receipt?.status}`);
    } catch (error: any) {
      setMessage(`Redeem failed: ${error.message}`);
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  }, [ethersSigner, fundNAV.address, fundNAV.abi, chainId, sameChain]);

  // Decrypt function (generic)
  const decryptHandle = useCallback(
    async (handle: string | undefined, setClear: (value: ClearValueType | undefined) => void, clearRef: { current: ClearValueType | undefined }, name: string) => {
      if (isRefreshingRef.current || isDecryptingRef.current) return;
      if (!fundNAV.address || !instance || !ethersSigner) return;

      if (handle === clearRef.current?.handle) return;
      if (!handle || handle === ethers.ZeroHash) {
        setClear(undefined);
        clearRef.current = undefined;
        return;
      }

      const thisChainId = chainId;
      const thisAddress = fundNAV.address;
      const thisHandle = handle;
      const thisEthersSigner = ethersSigner;

      isDecryptingRef.current = true;
      setIsDecrypting(true);
      setMessage(`Decrypting ${name}...`);

      const run = async () => {
        const isStale = () =>
          thisAddress !== fundNAVRef.current?.address ||
          !sameChain.current(thisChainId) ||
          !sameSigner.current(thisEthersSigner);

        try {
          const sig = await FhevmDecryptionSignature.loadOrSign(
            instance,
            [fundNAV.address as `0x${string}`],
            ethersSigner,
            fhevmDecryptionSignatureStorage
          );

          if (!sig) {
            setMessage(`Unable to build FHEVM decryption signature for ${name}`);
            return;
          }

          if (isStale()) {
            setMessage(`Ignore FHEVM decryption for ${name}`);
            return;
          }

          const res = await instance.userDecrypt(
            [{ handle: thisHandle, contractAddress: thisAddress }],
            sig.privateKey,
            sig.publicKey,
            sig.signature,
            sig.contractAddresses,
            sig.userAddress,
            sig.startTimestamp,
            sig.durationDays
          );

          if (isStale()) {
            setMessage(`Ignore FHEVM decryption for ${name}`);
            return;
          }

          const clear = { handle: thisHandle, clear: res[thisHandle as `0x${string}`] };
          setClear(clear);
          clearRef.current = clear;
          setMessage(`${name} decrypted: ${clear.clear}`);
        } catch (error: any) {
          setMessage(`Decryption failed for ${name}: ${error.message}`);
        } finally {
          isDecryptingRef.current = false;
          setIsDecrypting(false);
        }
      };

      run();
    },
    [
      fhevmDecryptionSignatureStorage,
      ethersSigner,
      fundNAV.address,
      instance,
      chainId,
      sameChain,
      sameSigner,
    ]
  );

  return {
    contractAddress: fundNAV.address,
    isDeployed,
    isFundManager,
    message,
    isRefreshing,
    isDecrypting,
    isSubmitting,
    refreshHandles,
    submitShare,
    updateNAV,
    setThreshold,
    calculateValue,
    checkRedemption,
    redeem,
    // Handles
    shareHandle,
    navHandle,
    thresholdHandle,
    valueHandle,
    eligibilityHandle,
    // Clear values
    clearShare,
    clearNav,
    clearThreshold,
    clearValue,
    clearEligibility,
    // Decrypt functions
    decryptShare: () => decryptHandle(shareHandle, setClearShare, clearShareRef, "share"),
    decryptNav: () => decryptHandle(navHandle, setClearNav, clearNavRef, "NAV"),
    decryptThreshold: () => decryptHandle(thresholdHandle, setClearThreshold, clearThresholdRef, "threshold"),
    decryptValue: () => decryptHandle(valueHandle, setClearValue, clearValueRef, "value"),
    decryptEligibility: () => decryptHandle(eligibilityHandle, setClearEligibility, clearEligibilityRef, "eligibility"),
  };
};

