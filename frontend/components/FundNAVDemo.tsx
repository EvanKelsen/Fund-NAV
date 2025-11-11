"use client";

import { useFhevm } from "@/fhevm/useFhevm";
import { useInMemoryStorage } from "@/hooks/useInMemoryStorage";
import { useMetaMaskEthersSigner } from "@/hooks/metamask/useMetaMaskEthersSigner";
import { useFundNAV } from "@/hooks/useFundNAV";
import { useState, useEffect } from "react";
import { ethers } from "ethers";

export const FundNAVDemo = () => {
  const { storage: fhevmDecryptionSignatureStorage } = useInMemoryStorage();
  const {
    provider,
    chainId,
    accounts,
    isConnected,
    connect,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
    initialMockChains,
  } = useMetaMaskEthersSigner();

  const {
    instance: fhevmInstance,
    status: fhevmStatus,
    error: fhevmError,
  } = useFhevm({
    provider,
    chainId,
    initialMockChains,
    enabled: true,
  });

  const fundNAV = useFundNAV({
    instance: fhevmInstance,
    fhevmDecryptionSignatureStorage,
    eip1193Provider: provider,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
  });

  // Input states
  const [shareInput, setShareInput] = useState<string>("");
  const [navInput, setNavInput] = useState<string>("");
  const [thresholdInput, setThresholdInput] = useState<string>("");
  
  // Tab navigation - default to investor if not fund manager, otherwise keep current tab
  const [activeTab, setActiveTab] = useState<"investor" | "manager" | "encrypted" | "status">("investor");
  
  // Reset to investor tab if switching from manager to non-manager
  useEffect(() => {
    if (activeTab === "manager" && !fundNAV.isFundManager) {
      setActiveTab("investor");
    }
  }, [activeTab, fundNAV.isFundManager]);

  const buttonClass =
    "inline-flex items-center justify-center rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white " +
    "transition-all duration-200 hover:bg-blue-700 active:scale-95 " +
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-black " +
    "disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-blue-600 disabled:active:scale-100";

  const inputClass =
    "w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 " +
    "focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent " +
    "disabled:opacity-50 disabled:cursor-not-allowed";

  const cardClass = "bg-gray-900 border border-gray-800 rounded-xl p-6";

  if (!isConnected) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen px-4">
        <div className="max-w-md w-full text-center space-y-8">
          <div className="space-y-3">
            <div className="w-20 h-20 bg-blue-600 rounded-2xl mx-auto flex items-center justify-center">
              <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <h2 className="text-3xl font-bold text-white">
              Welcome to Fund NAV
            </h2>
            <p className="text-gray-400 text-lg">
              Connect your wallet to access the private fund management system
            </p>
          </div>
          <button 
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 px-6 rounded-lg transition-all duration-200 active:scale-95 flex items-center justify-center gap-3"
            onClick={connect}
          >
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
              <path d="M22.5 10.5c0-1.5-1.2-2.7-2.7-2.7h-3.6L14.4 4c-.3-.6-.9-1-1.5-1h-1.8c-.6 0-1.2.4-1.5 1L7.8 7.8H4.2C2.7 7.8 1.5 9 1.5 10.5v7.2c0 1.5 1.2 2.7 2.7 2.7h15.6c1.5 0 2.7-1.2 2.7-2.7v-7.2z"/>
            </svg>
            Connect MetaMask Wallet
          </button>
          <p className="text-gray-500 text-sm">
            Make sure you have MetaMask installed and unlocked
          </p>
        </div>
      </div>
    );
  }

  // Only show "Contract Not Deployed" if chainId is defined and contract is not deployed
  if (chainId !== undefined && fundNAV.isDeployed === false) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen px-4">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="w-20 h-20 bg-red-600 rounded-2xl mx-auto flex items-center justify-center">
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white mb-3">
              Contract Not Deployed
            </h2>
            <p className="text-gray-400 mb-2">
              The Fund NAV contract is not available on this network
            </p>
            <p className="text-sm text-gray-500">
              Current Chain ID: <span className="font-mono text-blue-400">{chainId}</span>
            </p>
          </div>
          <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 text-left">
            <p className="text-sm text-gray-400">
              Please deploy the contract first or switch to the correct network in your MetaMask wallet.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: "investor" as const, label: "Investor", icon: "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" },
    ...(fundNAV.isFundManager ? [{ id: "manager" as const, label: "Fund Manager", icon: "M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" }] : []),
    { id: "encrypted" as const, label: "Encrypted Data", icon: "M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" },
    { id: "status" as const, label: "System Status", icon: "M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" },
  ];

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="bg-gray-900 border-b border-gray-800">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-start justify-between">
            <div className="space-y-2">
              <h1 className="text-4xl font-bold text-white">Fund NAV System</h1>
              <p className="text-gray-400 text-lg">
                Private fund management with fully homomorphic encryption
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${
                fhevmStatus === "ready" ? "bg-green-500" : 
                fhevmStatus === "error" ? "bg-red-500" : 
                "bg-yellow-500"
              } animate-pulse`}></div>
              <span className="text-sm text-gray-400 uppercase tracking-wide">{fhevmStatus}</span>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-black border border-gray-800 rounded-lg p-4">
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Chain ID</p>
              <p className="text-white font-mono text-lg">{chainId}</p>
            </div>
            <div className="bg-black border border-gray-800 rounded-lg p-4">
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Wallet Address</p>
              <p className="text-white font-mono text-lg">{accounts?.[0]?.slice(0, 10)}...{accounts?.[0]?.slice(-8)}</p>
            </div>
            <div className="bg-black border border-gray-800 rounded-lg p-4">
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Contract</p>
              <p className="text-white font-mono text-sm break-all">{fundNAV.contractAddress?.slice(0, 16)}...</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-gray-900 border-b border-gray-800 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4">
          <nav className="flex space-x-1" aria-label="Tabs">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? "border-blue-500 text-white"
                    : "border-transparent text-gray-400 hover:text-gray-300 hover:border-gray-700"
                }`}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={tab.icon} />
                </svg>
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Info Banner for Non-Managers */}
      {!fundNAV.isFundManager && (
        <div className="max-w-7xl mx-auto px-4 pt-4">
          <div className="bg-yellow-900/20 border border-yellow-800 rounded-lg p-4 flex items-start gap-3">
            <svg className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div className="flex-1">
              <p className="text-sm text-yellow-400 font-medium mb-1">Limited Access</p>
              <p className="text-xs text-yellow-500">
                Some features and data are only accessible to the contract deployer (Fund Manager). As an investor, you can view and manage your own encrypted share, portfolio value, and redemption eligibility.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tab Content */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Investor Tab */}
        {activeTab === "investor" && (
          <div className="space-y-6">
            <div className={cardClass}>
              <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
                <svg className="w-6 h-6 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                Investor Actions
              </h2>
              
              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Your Share Amount
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={shareInput}
                      onChange={(e) => setShareInput(e.target.value)}
                      className={inputClass}
                      placeholder="e.g., 1000"
                      disabled={fundNAV.isSubmitting}
                    />
                    <button
                      className={buttonClass + " whitespace-nowrap"}
                      onClick={() => {
                        const value = Number(shareInput);
                        if (value > 0) {
                          fundNAV.submitShare(value);
                          setShareInput("");
                        }
                      }}
                      disabled={!shareInput || fundNAV.isSubmitting || !fhevmInstance}
                    >
                      Submit
                    </button>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Your share will be encrypted before submission</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    className={buttonClass + " text-sm"}
                    onClick={fundNAV.calculateValue}
                    disabled={fundNAV.isSubmitting || !fhevmInstance}
                  >
                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                    </svg>
                    Calculate Value
                  </button>

                  <button
                    className={buttonClass + " text-sm"}
                    onClick={fundNAV.checkRedemption}
                    disabled={fundNAV.isSubmitting || !fhevmInstance}
                  >
                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Check Eligibility
                  </button>
                </div>

                <button
                  className={buttonClass + " w-full bg-green-600 hover:bg-green-700 disabled:hover:bg-green-600"}
                  onClick={fundNAV.redeem}
                  disabled={fundNAV.isSubmitting || !fhevmInstance}
                >
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  Execute Redemption
                </button>
              </div>
            </div>

            {/* Current Status Message */}
            <div className={cardClass}>
              <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Operation Status
              </h3>
              <div className="bg-black border border-gray-800 rounded-lg p-4">
                <p className="text-sm text-gray-300 font-mono break-words">
                  {fundNAV.message || "Ready to submit shares and perform operations..."}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Manager Tab */}
        {activeTab === "manager" && (
          <div className="space-y-6">
            <div className={cardClass}>
              <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
                <svg className="w-6 h-6 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
                Fund Manager Actions
              </h2>
              
              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Fund Net Asset Value (NAV)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={navInput}
                      onChange={(e) => setNavInput(e.target.value)}
                      className={inputClass}
                      placeholder="e.g., 150"
                      disabled={fundNAV.isSubmitting}
                    />
                    <button
                      className={buttonClass + " whitespace-nowrap bg-purple-600 hover:bg-purple-700 disabled:hover:bg-purple-600"}
                      onClick={() => {
                        const value = Number(navInput);
                        if (value > 0) {
                          fundNAV.updateNAV(value);
                          setNavInput("");
                        }
                      }}
                      disabled={!navInput || fundNAV.isSubmitting || !fhevmInstance}
                    >
                      Update
                    </button>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">NAV will be encrypted and stored on-chain</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Redemption Threshold
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={thresholdInput}
                      onChange={(e) => setThresholdInput(e.target.value)}
                      className={inputClass}
                      placeholder="e.g., 100000"
                      disabled={fundNAV.isSubmitting}
                    />
                    <button
                      className={buttonClass + " whitespace-nowrap bg-purple-600 hover:bg-purple-700 disabled:hover:bg-purple-600"}
                      onClick={() => {
                        const value = Number(thresholdInput);
                        if (value > 0) {
                          fundNAV.setThreshold(value);
                          setThresholdInput("");
                        }
                      }}
                      disabled={!thresholdInput || fundNAV.isSubmitting || !fhevmInstance}
                    >
                      Set
                    </button>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Minimum portfolio value required for redemption</p>
                </div>
              </div>
            </div>

            {/* Current Status Message */}
            <div className={cardClass}>
              <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Operation Status
              </h3>
              <div className="bg-black border border-gray-800 rounded-lg p-4">
                <p className="text-sm text-gray-300 font-mono break-words">
                  {fundNAV.message || "Ready to update NAV and set thresholds..."}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Encrypted Data Tab */}
        {activeTab === "encrypted" && (
          <div className="space-y-6">
            {!fundNAV.isFundManager && (
              <div className="bg-yellow-900/20 border border-yellow-800 rounded-lg p-4 flex items-start gap-3">
                <svg className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                <div className="flex-1">
                  <p className="text-sm text-yellow-400 font-medium mb-1">Restricted Data Access</p>
                  <p className="text-xs text-yellow-500">
                    NAV and Threshold data are only visible to the contract deployer (Fund Manager). You can view and decrypt your own Share, Portfolio Value, and Eligibility Status.
                  </p>
                </div>
              </div>
            )}
            <div className={cardClass}>
              <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
                <svg className="w-6 h-6 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                Encrypted Data & Decryption
              </h2>
              <div className="space-y-4">
                {/* First Row: Share, Portfolio Value, Eligibility Status */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Share */}
                  <div className="bg-black border border-gray-800 rounded-lg p-5">
                    <h3 className="font-semibold text-white mb-3 flex items-center gap-2">
                      <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                      Your Share
                    </h3>
                    <div className="mb-3">
                      <p className="text-xs text-gray-500 mb-1.5">Encrypted Handle:</p>
                      <p className="font-mono text-xs break-all text-gray-400 bg-gray-900 p-2 rounded">
                        {fundNAV.shareHandle ? fundNAV.shareHandle.slice(0, 20) + "..." : "Not submitted yet"}
                      </p>
                    </div>
                    {fundNAV.clearShare && (
                      <div className="mb-3 bg-blue-900/20 border border-blue-800 rounded p-3">
                        <p className="text-xs text-blue-400 mb-1">Decrypted Value:</p>
                        <p className="font-mono text-2xl font-bold text-blue-400">
                          {fundNAV.clearShare.clear.toString()}
                        </p>
                      </div>
                    )}
                    <button
                      className={buttonClass + " w-full text-sm"}
                      onClick={fundNAV.decryptShare}
                      disabled={!fundNAV.shareHandle || fundNAV.isDecrypting || !fhevmInstance}
                    >
                      {fundNAV.clearShare ? "Re-decrypt" : "Decrypt"}
                    </button>
                  </div>

                  {/* Portfolio Value */}
                  <div className="bg-black border border-gray-800 rounded-lg p-5">
                    <h3 className="font-semibold text-white mb-3 flex items-center gap-2">
                      <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                      Portfolio Value
                    </h3>
                    <div className="mb-3">
                      <p className="text-xs text-gray-500 mb-1.5">Encrypted Handle:</p>
                      <p className="font-mono text-xs break-all text-gray-400 bg-gray-900 p-2 rounded">
                        {fundNAV.valueHandle ? fundNAV.valueHandle.slice(0, 20) + "..." : "Not calculated yet"}
                      </p>
                    </div>
                    {fundNAV.clearValue && (
                      <div className="mb-3 bg-green-900/20 border border-green-800 rounded p-3">
                        <p className="text-xs text-green-400 mb-1">Decrypted Value:</p>
                        <p className="font-mono text-2xl font-bold text-green-400">
                          {fundNAV.clearValue.clear.toString()}
                        </p>
                      </div>
                    )}
                    <button
                      className={buttonClass + " w-full text-sm bg-green-600 hover:bg-green-700 disabled:hover:bg-green-600"}
                      onClick={fundNAV.decryptValue}
                      disabled={!fundNAV.valueHandle || fundNAV.isDecrypting || !fhevmInstance}
                    >
                      {fundNAV.clearValue ? "Re-decrypt" : "Decrypt"}
                    </button>
                  </div>

                  {/* Redemption Eligibility */}
                  <div className="bg-black border border-gray-800 rounded-lg p-5">
                    <h3 className="font-semibold text-white mb-3 flex items-center gap-2">
                      <span className="w-2 h-2 bg-yellow-500 rounded-full"></span>
                      Eligibility Status
                    </h3>
                    <div className="mb-3">
                      <p className="text-xs text-gray-500 mb-1.5">Encrypted Handle:</p>
                      <p className="font-mono text-xs break-all text-gray-400 bg-gray-900 p-2 rounded">
                        {fundNAV.eligibilityHandle ? fundNAV.eligibilityHandle.slice(0, 20) + "..." : "Not checked yet"}
                      </p>
                    </div>
                    {fundNAV.clearEligibility && (
                      <div className={`mb-3 rounded p-3 ${
                        fundNAV.clearEligibility.clear === true 
                          ? "bg-green-900/20 border border-green-800" 
                          : "bg-red-900/20 border border-red-800"
                      }`}>
                        <p className={`text-xs mb-1 ${
                          fundNAV.clearEligibility.clear === true ? "text-green-400" : "text-red-400"
                        }`}>
                          Decrypted Status:
                        </p>
                        <p className={`font-bold text-xl ${
                          fundNAV.clearEligibility.clear === true ? "text-green-400" : "text-red-400"
                        }`}>
                          {fundNAV.clearEligibility.clear === true ? "✓ Eligible" : "✗ Not Eligible"}
                        </p>
                      </div>
                    )}
                    <button
                      className={buttonClass + " w-full text-sm bg-yellow-600 hover:bg-yellow-700 disabled:hover:bg-yellow-600"}
                      onClick={fundNAV.decryptEligibility}
                      disabled={!fundNAV.eligibilityHandle || fundNAV.isDecrypting || !fhevmInstance}
                    >
                      {fundNAV.clearEligibility ? "Re-decrypt" : "Decrypt"}
                    </button>
                  </div>
                </div>

                {/* Second Row: NAV and Threshold (only for fund manager) */}
                {fundNAV.isFundManager && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* NAV */}
                    <div className="bg-black border border-gray-800 rounded-lg p-5">
                      <h3 className="font-semibold text-white mb-3 flex items-center gap-2">
                        <span className="w-2 h-2 bg-purple-500 rounded-full"></span>
                        NAV
                      </h3>
                      <div className="mb-3">
                        <p className="text-xs text-gray-500 mb-1.5">Encrypted Handle:</p>
                        <p className="font-mono text-xs break-all text-gray-400 bg-gray-900 p-2 rounded">
                          {fundNAV.navHandle ? fundNAV.navHandle.slice(0, 20) + "..." : "Not set yet"}
                        </p>
                      </div>
                      {fundNAV.clearNav && (
                        <div className="mb-3 bg-purple-900/20 border border-purple-800 rounded p-3">
                          <p className="text-xs text-purple-400 mb-1">Decrypted Value:</p>
                          <p className="font-mono text-2xl font-bold text-purple-400">
                            {fundNAV.clearNav.clear.toString()}
                          </p>
                        </div>
                      )}
                      <button
                        className={buttonClass + " w-full text-sm bg-purple-600 hover:bg-purple-700 disabled:hover:bg-purple-600"}
                        onClick={fundNAV.decryptNav}
                        disabled={!fundNAV.navHandle || fundNAV.isDecrypting || !fhevmInstance}
                      >
                        {fundNAV.clearNav ? "Re-decrypt" : "Decrypt"}
                      </button>
                    </div>

                    {/* Threshold */}
                    {fundNAV.thresholdHandle && (
                      <div className="bg-black border border-gray-800 rounded-lg p-5">
                        <h3 className="font-semibold text-white mb-3 flex items-center gap-2">
                          <span className="w-2 h-2 bg-orange-500 rounded-full"></span>
                          Threshold
                        </h3>
                        <div className="mb-3">
                          <p className="text-xs text-gray-500 mb-1.5">Encrypted Handle:</p>
                          <p className="font-mono text-xs break-all text-gray-400 bg-gray-900 p-2 rounded">
                            {fundNAV.thresholdHandle.slice(0, 20) + "..."}
                          </p>
                        </div>
                        {fundNAV.clearThreshold && (
                          <div className="mb-3 bg-orange-900/20 border border-orange-800 rounded p-3">
                            <p className="text-xs text-orange-400 mb-1">Decrypted Value:</p>
                            <p className="font-mono text-2xl font-bold text-orange-400">
                              {fundNAV.clearThreshold.clear.toString()}
                            </p>
                          </div>
                        )}
                        <button
                          className={buttonClass + " w-full text-sm bg-orange-600 hover:bg-orange-700 disabled:hover:bg-orange-600"}
                          onClick={fundNAV.decryptThreshold}
                          disabled={!fundNAV.thresholdHandle || fundNAV.isDecrypting || !fhevmInstance}
                        >
                          {fundNAV.clearThreshold ? "Re-decrypt" : "Decrypt"}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* System Status Tab */}
        {activeTab === "status" && (
          <div className="space-y-6">
            <div className={cardClass}>
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                System Activity
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex items-center justify-between bg-black border border-gray-800 rounded-lg p-4">
                  <span className="text-gray-400">Refreshing Data</span>
                  <span className={`font-semibold ${fundNAV.isRefreshing ? "text-yellow-500" : "text-gray-600"}`}>
                    {fundNAV.isRefreshing ? "Active" : "Idle"}
                  </span>
                </div>
                <div className="flex items-center justify-between bg-black border border-gray-800 rounded-lg p-4">
                  <span className="text-gray-400">Decrypting Values</span>
                  <span className={`font-semibold ${fundNAV.isDecrypting ? "text-yellow-500" : "text-gray-600"}`}>
                    {fundNAV.isDecrypting ? "Active" : "Idle"}
                  </span>
                </div>
                <div className="flex items-center justify-between bg-black border border-gray-800 rounded-lg p-4">
                  <span className="text-gray-400">Transaction Pending</span>
                  <span className={`font-semibold ${fundNAV.isSubmitting ? "text-yellow-500" : "text-gray-600"}`}>
                    {fundNAV.isSubmitting ? "Yes" : "No"}
                  </span>
                </div>
              </div>
              {fhevmError && (
                <div className="mt-4 bg-red-900/20 border border-red-800 rounded-lg p-4">
                  <p className="text-red-400 text-sm">
                    <span className="font-semibold">Error: </span>{fhevmError.message}
                  </p>
                </div>
              )}
            </div>

            {/* Status Console */}
            <div className={cardClass}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  System Console
                </h3>
                <button
                  className="text-sm px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  onClick={fundNAV.refreshHandles}
                  disabled={fundNAV.isRefreshing || !fhevmInstance}
                >
                  {fundNAV.isRefreshing ? "Refreshing..." : "Refresh Data"}
                </button>
              </div>
              <div className="bg-black border border-gray-800 rounded-lg p-4">
                <p className="text-sm text-gray-300 font-mono break-words">
                  {fundNAV.message || "System ready. Waiting for your actions..."}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
