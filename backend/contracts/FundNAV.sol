// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint32, externalEuint32, ebool} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title Fund NAV - Private Fund Net Asset Value and Redemption Verification System
/// @notice A FHEVM-based system for encrypted share submission, NAV calculation, and redemption verification
/// @dev All operations are performed on encrypted data to maintain privacy
contract FundNAV is ZamaEthereumConfig {
    // Fund manager address
    address public fundManager;
    
    // Encrypted NAV (Net Asset Value) of the fund
    euint32 private _encryptedNAV;
    
    // Encrypted redemption threshold
    euint32 private _encryptedThreshold;
    
    // Mapping from investor address to encrypted share
    mapping(address => euint32) private _investorShares;
    
    // Mapping from investor address to encrypted portfolio value (share * NAV)
    mapping(address => euint32) private _investorValues;
    
    // Mapping from investor address to encrypted redemption eligibility (true if value >= threshold)
    mapping(address => ebool) private _redemptionEligibility;
    
    // Events
    event ShareSubmitted(address indexed investor, externalEuint32 share);
    event NAVUpdated(address indexed manager, externalEuint32 nav);
    event ThresholdUpdated(address indexed manager, externalEuint32 threshold);
    event ValueCalculated(address indexed investor);
    event RedemptionChecked(address indexed investor, bool eligible);
    event RedemptionExecuted(address indexed investor);

    /// @notice Constructor sets the fund manager
    /// @param manager The address of the fund manager
    constructor(address manager) {
        require(manager != address(0), "Invalid manager address");
        fundManager = manager;
    }

    /// @notice Modifier to ensure only fund manager can call
    modifier onlyManager() {
        require(msg.sender == fundManager, "Only fund manager");
        _;
    }

    /// @notice Submit encrypted share by investor
    /// @param encryptedShare The encrypted share value
    /// @param proof The input proof for the encrypted share
    /// @dev Investors use this to submit their encrypted share holdings
    function submitShare(externalEuint32 encryptedShare, bytes calldata proof) external {
        euint32 share = FHE.fromExternal(encryptedShare, proof);
        
        // Store the encrypted share
        _investorShares[msg.sender] = share;
        
        // Grant ACL permissions
        FHE.allowThis(_investorShares[msg.sender]);
        FHE.allow(_investorShares[msg.sender], msg.sender);
        
        emit ShareSubmitted(msg.sender, encryptedShare);
    }

    /// @notice Update encrypted NAV by fund manager
    /// @param encryptedNAV The encrypted Net Asset Value
    /// @param proof The input proof for the encrypted NAV
    /// @dev Only fund manager can update the NAV
    function updateNAV(externalEuint32 encryptedNAV, bytes calldata proof) external onlyManager {
        euint32 nav = FHE.fromExternal(encryptedNAV, proof);
        
        _encryptedNAV = nav;
        
        // Grant ACL permissions
        FHE.allowThis(_encryptedNAV);
        FHE.allow(_encryptedNAV, msg.sender);
        
        emit NAVUpdated(msg.sender, encryptedNAV);
    }

    /// @notice Set encrypted redemption threshold by fund manager
    /// @param encryptedThreshold The encrypted threshold value
    /// @param proof The input proof for the encrypted threshold
    /// @dev Only fund manager can set the threshold
    function setThreshold(externalEuint32 encryptedThreshold, bytes calldata proof) external onlyManager {
        euint32 threshold = FHE.fromExternal(encryptedThreshold, proof);
        
        _encryptedThreshold = threshold;
        
        // Grant ACL permissions
        FHE.allowThis(_encryptedThreshold);
        FHE.allow(_encryptedThreshold, msg.sender);
        
        emit ThresholdUpdated(msg.sender, encryptedThreshold);
    }

    /// @notice Calculate encrypted portfolio value (share * NAV) for an investor
    /// @param investor The address of the investor
    /// @dev Calculates enc_value = enc_share * enc_nav
    function calculateValue(address investor) external {
        euint32 share = _investorShares[investor];
        euint32 nav = _encryptedNAV;
        
        // Calculate encrypted value: share * NAV
        euint32 value = FHE.mul(share, nav);
        
        _investorValues[investor] = value;
        
        // Grant ACL permissions
        FHE.allowThis(_investorValues[investor]);
        FHE.allow(_investorValues[investor], investor);
        
        emit ValueCalculated(investor);
    }

    /// @notice Check if investor meets redemption condition (value >= threshold)
    /// @param investor The address of the investor
    /// @dev Returns encrypted boolean result indicating eligibility
    function checkRedemption(address investor) external {
        euint32 value = _investorValues[investor];
        euint32 threshold = _encryptedThreshold;
        
        // Check if value >= threshold (encrypted comparison)
        ebool eligible = FHE.ge(value, threshold);
        
        _redemptionEligibility[investor] = eligible;
        
        // Grant ACL permissions
        FHE.allowThis(_redemptionEligibility[investor]);
        FHE.allow(_redemptionEligibility[investor], investor);
        
        emit RedemptionChecked(investor, false); // We can't decrypt here, so pass false
    }

    /// @notice Execute redemption if eligible
    /// @dev This function can be called by the investor after checking eligibility
    /// @dev In a production system, this would trigger encrypted profit distribution
    function redeem() external {
        // Note: In a real implementation, we would need to decrypt the eligibility
        // stored in _redemptionEligibility[msg.sender] and perform additional checks.
        // For this example, we emit the event.
        // The actual redemption logic would involve encrypted profit calculations.
        
        emit RedemptionExecuted(msg.sender);
    }

    /// @notice Get encrypted share for an investor
    /// @param investor The address of the investor
    /// @return The encrypted share value
    function getShare(address investor) external view returns (euint32) {
        return _investorShares[investor];
    }

    /// @notice Get encrypted NAV
    /// @return The encrypted NAV value
    function getNAV() external view returns (euint32) {
        return _encryptedNAV;
    }

    /// @notice Get encrypted threshold
    /// @return The encrypted threshold value
    function getThreshold() external view returns (euint32) {
        return _encryptedThreshold;
    }

    /// @notice Get encrypted portfolio value for an investor
    /// @param investor The address of the investor
    /// @return The encrypted portfolio value
    function getValue(address investor) external view returns (euint32) {
        return _investorValues[investor];
    }

    /// @notice Get encrypted redemption eligibility for an investor
    /// @param investor The address of the investor
    /// @return The encrypted eligibility boolean
    function getRedemptionEligibility(address investor) external view returns (ebool) {
        return _redemptionEligibility[investor];
    }
}

