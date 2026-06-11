// SPDX-License-Identifier: GPL-3.0

pragma solidity >=0.7.0 <0.9.0;

contract Upload {

  struct Access {
    address user;
    bool access;
  }

  // All URLs for each owner
  mapping(address => string[]) private value;

  // Whole-wallet access (legacy / fallback)
  mapping(address => mapping(address => bool)) private ownership;
  mapping(address => Access[]) private accessList;
  mapping(address => mapping(address => bool)) private previousData;

  // Per-URL access: owner => urlHash => viewer => bool
  mapping(address => mapping(bytes32 => mapping(address => bool))) private urlAccess;
  // Per-URL access list: owner => urlHash => Access[]
  mapping(address => mapping(bytes32 => Access[])) private urlAccessList;
  mapping(address => mapping(bytes32 => mapping(address => bool))) private urlPreviousData;

  // ─── helpers ────────────────────────────────────────────────────────────────

  function _hashUrl(string memory url) internal pure returns (bytes32) {
    return keccak256(abi.encodePacked(url));
  }

  // ─── upload / delete ────────────────────────────────────────────────────────

  function add(address _user, string memory url) external {
    value[_user].push(url);
  }

  /// @notice Delete a file by index. Swaps with the last element to avoid gaps.
  function deleteFile(uint256 index) external {
    string[] storage files = value[msg.sender];
    require(index < files.length, "Index out of bounds");

    bytes32 urlHash = _hashUrl(files[index]);

    // Revoke all per-url access for this file
    Access[] storage uList = urlAccessList[msg.sender][urlHash];
    for (uint i = 0; i < uList.length; i++) {
      urlAccess[msg.sender][urlHash][uList[i].user] = false;
      uList[i].access = false;
    }

    // Swap & pop
    files[index] = files[files.length - 1];
    files.pop();
  }

  // ─── whole-wallet access ─────────────────────────────────────────────────────

  function allow(address user) external {
    ownership[msg.sender][user] = true;
    if (previousData[msg.sender][user]) {
      for (uint i = 0; i < accessList[msg.sender].length; i++) {
        if (accessList[msg.sender][i].user == user) {
          accessList[msg.sender][i].access = true;
        }
      }
    } else {
      accessList[msg.sender].push(Access(user, true));
      previousData[msg.sender][user] = true;
    }
  }

  function disallow(address user) public {
    ownership[msg.sender][user] = false;
    for (uint i = 0; i < accessList[msg.sender].length; i++) {
      if (accessList[msg.sender][i].user == user) {
        accessList[msg.sender][i].access = false;
      }
    }
  }

  function shareAccess() public view returns (Access[] memory) {
    return accessList[msg.sender];
  }

  // ─── per-URL access ──────────────────────────────────────────────────────────

  /// @notice Grant a specific viewer access to a single file (by its URL).
  function allowUrl(string memory url, address user) external {
    bytes32 h = _hashUrl(url);
    urlAccess[msg.sender][h][user] = true;
    if (urlPreviousData[msg.sender][h][user]) {
      Access[] storage list = urlAccessList[msg.sender][h];
      for (uint i = 0; i < list.length; i++) {
        if (list[i].user == user) {
          list[i].access = true;
        }
      }
    } else {
      urlAccessList[msg.sender][h].push(Access(user, true));
      urlPreviousData[msg.sender][h][user] = true;
    }
  }

  /// @notice Revoke a specific viewer's access to a single file.
  function disallowUrl(string memory url, address user) external {
    bytes32 h = _hashUrl(url);
    urlAccess[msg.sender][h][user] = false;
    Access[] storage list = urlAccessList[msg.sender][h];
    for (uint i = 0; i < list.length; i++) {
      if (list[i].user == user) {
        list[i].access = false;
      }
    }
  }

  /// @notice Return the per-URL access list for a given file owned by caller.
  function shareUrlAccess(string memory url) public view returns (Access[] memory) {
    return urlAccessList[msg.sender][_hashUrl(url)];
  }

  // ─── display ─────────────────────────────────────────────────────────────────

  /// @notice Return all files that msg.sender is allowed to see from _user.
  /// Whole-wallet access → all files.
  /// Otherwise returns only the files for which per-URL access was granted.
  function display(address _user) external view returns (string[] memory) {
    if (_user == msg.sender) {
      return value[_user];
    }

    require(
      ownership[_user][msg.sender] || _hasAnyUrlAccess(_user),
      "You don't have access"
    );

    if (ownership[_user][msg.sender]) {
      return value[_user];
    }

    // Build filtered list
    string[] storage all = value[_user];
    uint count = 0;
    for (uint i = 0; i < all.length; i++) {
      if (urlAccess[_user][_hashUrl(all[i])][msg.sender]) {
        count++;
      }
    }

    string[] memory result = new string[](count);
    uint j = 0;
    for (uint i = 0; i < all.length; i++) {
      if (urlAccess[_user][_hashUrl(all[i])][msg.sender]) {
        result[j++] = all[i];
      }
    }
    return result;
  }

  /// @dev Check if msg.sender has per-URL access to at least one file of _user.
  function _hasAnyUrlAccess(address _user) internal view returns (bool) {
    string[] storage all = value[_user];
    for (uint i = 0; i < all.length; i++) {
      if (urlAccess[_user][_hashUrl(all[i])][msg.sender]) {
        return true;
      }
    }
    return false;
  }
}
