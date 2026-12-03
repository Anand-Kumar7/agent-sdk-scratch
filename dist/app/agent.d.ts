export interface IMessage {
    role: 'user' | 'assistant' | 'developer';
    content: string;
}
export interface ITool {
    name: string;
    description: string;
    doc?: string;
    executor: (input: string) => Promise<string>;
}
export type Interceptor = (message: IMessage) => void;
export declare class AgentBuilder {
    instructions: string | undefined;
    toolList: ITool[];
    constructor();
    setIntructions(instructions: string): this;
    tool(t: ITool): this;
    build(): Agent;
}
export declare class Agent {
    private instructions;
    private messageHistory;
    private toolMap;
    private openai;
    private interceptors;
    private MAX_LOOP;
    constructor(builder: AgentBuilder);
    attachInterceptor(interceptor: Interceptor): void;
    private notifyInterceptors;
    static builder(): AgentBuilder;
    printSystemPrompt(): void;
    run(query: string): Promise<IMessage[] | undefined>;
}
//# sourceMappingURL=agent.d.ts.map