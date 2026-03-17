import { Contract, JsonRpcProvider, getAddress, isHexString, verifyMessage } from "ethers";

const REGISTRY_ABI = [
  "function ownerOf(uint256 agentId) view returns (address)",
  "function tokenURI(uint256 agentId) view returns (string)",
] as const;

export class EthereumService {
  private readonly provider: JsonRpcProvider;
  private readonly contract: Contract;

  constructor(rpcUrl: string, registryAddress: string) {
    this.provider = new JsonRpcProvider(rpcUrl);
    this.contract = new Contract(registryAddress, REGISTRY_ABI, this.provider);
  }

  verifySignature(message: string, signature: string): string {
    if (!isHexString(signature)) {
      throw new Error("INVALID_SIGNATURE");
    }

    try {
      return getAddress(verifyMessage(message, signature));
    } catch {
      throw new Error("SIGNATURE_MISMATCH");
    }
  }

  async verifyAgentOwnership(ownerAddress: string, agentId: number): Promise<boolean> {
    try {
      const currentOwner = getAddress((await this.contract.ownerOf(agentId)) as string);
      return currentOwner.toLowerCase() === getAddress(ownerAddress).toLowerCase();
    } catch {
      return false;
    }
  }

  async ownerOf(agentId: number): Promise<string> {
    try {
      return getAddress((await this.contract.ownerOf(agentId)) as string);
    } catch (error) {
      if (this.isCallException(error)) {
        throw new Error("AGENT_NOT_FOUND");
      }
      throw new Error("RPC_ERROR");
    }
  }

  async tokenUri(agentId: number): Promise<string | null> {
    try {
      return (await this.contract.tokenURI(agentId)) as string;
    } catch {
      return null;
    }
  }

  private isCallException(error: unknown): boolean {
    return (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "CALL_EXCEPTION"
    );
  }
}
