import { HARNESS_PROMPT } from "./config.js";
import Openai from 'openai';
export class AgentBuilder {
    instructions;
    toolList;
    constructor() {
        this.toolList = [];
    }
    setIntructions(instructions) {
        this.instructions = instructions;
        return this;
    }
    tool(t) {
        this.toolList.push(t);
        return this;
    }
    build() {
        return new Agent(this);
    }
}
export class Agent {
    instructions;
    messageHistory;
    toolMap;
    openai;
    interceptors;
    MAX_LOOP = 30;
    constructor(builder) {
        this.toolMap = new Map();
        this.openai = new Openai({
            apiKey: 'AQ.Ab8RN6JQG9kGbZqlm9FXoxeLpYMNfg2ckgVFwGip2CoS_kelYg',
            baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/"
        });
        this.interceptors = [];
        for (const t of builder.toolList) {
            this.toolMap.set(t.name, t);
        }
        this.instructions = `
            ${HARNESS_PROMPT}\n\n

            System Prompt:
            ${builder.instructions}

            Available Tools:
            ${builder.toolList.map(t => JSON.stringify({ functionName: t.name, functionDescription: t.description, functionDoc: t.doc })).join('\n')}

        `;
        this.messageHistory = [];
    }
    attachInterceptor(interceptor) {
        this.interceptors.push(interceptor);
    }
    notifyInterceptors(message) {
        for (const interceptor of this.interceptors) {
            interceptor(message);
        }
    }
    static builder() {
        return new AgentBuilder();
    }
    printSystemPrompt() {
        console.log(this.instructions);
    }
    async run(query) {
        // Append Query to Message HISTORY
        this.messageHistory.push({ role: 'user', content: query });
        for (let i = 0; i < this.MAX_LOOP; i++) {
            // .. LLMResponse = Call LLM (SYSTEM PROMT + MESSAGE HISTORY)
            const llmResponse = await this.openai.chat.completions.create({
                model: 'gemini-2.5-flash', // or 'gemini-2.5-pro'
                response_format: { type: "json_object" },
                messages: [
                    { role: 'system', content: this.instructions },
                    ...this.messageHistory.map(e => ({ role: e.role, content: e.content }))
                ]
            });
            const rawLLMResponse = llmResponse.choices[0]?.message.content;
            // Append LLMResponse to Message HISTORY
            this.messageHistory.push({ role: 'assistant', content: rawLLMResponse });
            this.notifyInterceptors({ role: 'assistant', content: rawLLMResponse });
            // Parse the Raw LLM Response to JSON Object
            const parsedReult = JSON.parse(rawLLMResponse);
            // if LLMResponse.step === "OUTPUT" break (Stop Condition)
            if (parsedReult.step.toLowerCase() === "output")
                return this.messageHistory;
            // if LLMResponse.step === "TOOL_REQUEST" 
            /**
             *     tool =  ToolMap . find ( LLMResponse.functionName )
             *     toolResult = tool.executor(LLMResponse.input)
             *     Append toolResult to Message HISTORY
             *      continue
             */
            if (parsedReult.step.toLowerCase() === "tool_request") {
                const { functionName, input } = parsedReult;
                const tool = this.toolMap.get(functionName);
                if (!tool) {
                    this.messageHistory.push({ role: 'developer', content: `Error: Function with name ${functionName} does not exists` });
                    continue;
                }
                const toolResult = await tool.executor(input);
                this.messageHistory.push({
                    role: 'developer', content: JSON.stringify({
                        functionName,
                        input,
                        toolResult
                    })
                });
                this.notifyInterceptors({
                    role: 'developer', content: JSON.stringify({
                        functionName,
                        input,
                        toolResult
                    })
                });
            }
        }
    }
}
//# sourceMappingURL=agent.js.map