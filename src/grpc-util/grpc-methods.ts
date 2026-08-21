/** Fully qualified gRPC method, for example package.Service/Method. */
export type GrpcMethod = `${string}/${string}`;

/** Preserves literal method names while validating their gRPC path format. */
export function defineGrpcMethods<
    const TMethods extends Record<string, GrpcMethod>,
>(methods: TMethods): TMethods {
    return methods;
}
