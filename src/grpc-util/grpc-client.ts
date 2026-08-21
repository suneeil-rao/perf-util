import grpc, {
    type ConnectParams,
    type Params,
    type Response,
} from "k6/net/grpc";

import type { GrpcMethod } from "./grpc-methods";

export interface GrpcConfig {
    /** gRPC address in host:port form, without http:// or https://. */
    endpoint: string;
    /** Import directories used when loading local proto files. */
    protoPaths?: readonly string[];
    /** Local proto files. Not required when server reflection is enabled. */
    protoFiles?: readonly string[];
    connectParams?: ConnectParams;
}

type DefaultRequests<TMethod extends string> = Record<TMethod, object>;

/**
 * Reusable unary gRPC client for k6 tests.
 *
 * Instantiate this class in the test's module scope because k6 requires proto
 * files to be loaded before the test starts.
 */
export class GrpcClient<
    TMethod extends string = GrpcMethod,
    TRequests extends DefaultRequests<TMethod> = DefaultRequests<TMethod>,
> {
    private readonly client: grpc.Client;
    private connected = false;

    constructor(private readonly config: GrpcConfig) {
        if (!config.endpoint.trim()) {
            throw new Error("A gRPC endpoint is required.");
        }

        const protoFiles: readonly string[] = config.protoFiles ?? [];
        if (protoFiles.length === 0 && !config.connectParams?.reflect) {
            throw new Error(
                "Provide at least one proto file or enable server reflection.",
            );
        }

        this.client = new grpc.Client();
        if (protoFiles.length > 0) {
            this.client.load([...(config.protoPaths ?? [])], ...protoFiles);
        }
    }

    connect(): void {
        if (this.connected) {
            return;
        }

        this.client.connect(this.config.endpoint, {
            plaintext: false,
            ...this.config.connectParams,
        });
        this.connected = true;
    }

    invoke<TSelectedMethod extends TMethod>(
        method: TSelectedMethod,
        payload: TRequests[TSelectedMethod],
        params: Params = {},
    ): Response {
        this.assertConnected();
        return this.client.invoke(method, payload, params);
    }

    asyncInvoke<TSelectedMethod extends TMethod>(
        method: TSelectedMethod,
        payload: TRequests[TSelectedMethod],
        params: Params = {},
    ): Promise<Response> {
        this.assertConnected();
        return this.client.asyncInvoke(method, payload, params);
    }

    close(): void {
        if (!this.connected) {
            return;
        }

        this.client.close();
        this.connected = false;
    }

    private assertConnected(): void {
        if (!this.connected) {
            throw new Error(
                "gRPC client is not connected. Call connect() first.",
            );
        }
    }
}
