"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseAgentURI = parseAgentURI;
/** Parse an agent:// URI */
function parseAgentURI(uri) {
    const match = uri.match(/^agent:\/\/([^.]+)\.([^/\s]+)/);
    if (!match)
        return null;
    return { name: match[1], domain: match[2], full: `${match[1]}.${match[2]}` };
}
//# sourceMappingURL=types.js.map