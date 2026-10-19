// The Ott extension: a client for haskott's language server.
//
// Everything Ott-specific happens in `haskott lsp`: diagnostics,
// navigation, rename and semantic tokens. The extension starts it, restarts
// it when its settings change, and contributes the language and a TextMate
// grammar that highlights until the semantic tokens arrive.

import * as vscode from "vscode";
import {
  LanguageClient,
  LanguageClientOptions,
  ServerOptions,
  TransportKind,
} from "vscode-languageclient/node";

let client: LanguageClient | undefined;

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  context.subscriptions.push(
    vscode.commands.registerCommand("ott.restartServer", restart),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration("ott.server")) {
        void restart();
      }
    }),
  );
  await start();
}

export async function deactivate(): Promise<void> {
  await stop();
}

async function start(): Promise<void> {
  const config = vscode.workspace.getConfiguration("ott");
  const command = config.get<string>("server.path", "haskott");
  const args = config.get<string[]>("server.args", ["lsp"]);
  const serverOptions: ServerOptions = { command, args, transport: TransportKind.stdio };
  const clientOptions: LanguageClientOptions = {
    documentSelector: [{ scheme: "file", language: "ott" }],
  };
  client = new LanguageClient("ott", "Ott (haskott)", serverOptions, clientOptions);
  try {
    await client.start();
  } catch (e) {
    client = undefined;
    const line = [command, ...args].join(" ");
    void vscode.window.showErrorMessage(
      `Ott: could not start \`${line}\`. Install haskott or set ott.server.path. (${String(e)})`,
    );
  }
}

async function stop(): Promise<void> {
  const running = client;
  client = undefined;
  if (running) {
    await running.stop();
  }
}

async function restart(): Promise<void> {
  await stop();
  await start();
}
