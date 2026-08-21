import { check, sleep } from "k6";
import grpc from "k6/net/grpc";

import {
    GrpcClient,
    defineGrpcMethods,
} from "../src/grpc-util/index";

const methods = defineGrpcMethods({
    sayHello: "HelloService/SayHello",
});

type HelloMethod = (typeof methods)[keyof typeof methods];

interface HelloRequests {
    [methods.sayHello]: {
        greeting: string;
    };
}

// k6 gRPC clients must be created in module scope.
const client = new GrpcClient<HelloMethod, HelloRequests>({
    endpoint: __ENV.GRPC_ENDPOINT ?? "grpc.postman-echo.com:80",
    connectParams: {
        plaintext: true,
        reflect: true,
    },
});

export const options = {
    vus: 1,
    iterations: 1,
};

export default function (): void {
    client.connect();

    const response = client.invoke(
        methods.sayHello,
        { greeting: "sunt labore in esse" },
        { tags: { name: "SayHello" } },
    );

    check(response, {
        "SayHello returns OK": (result): boolean =>
            result.status === grpc.StatusOK,
        "SayHello returns a message": (result): boolean =>
            Object.keys(result.message).length > 0,
    });

    client.close();
    sleep(1);
}
