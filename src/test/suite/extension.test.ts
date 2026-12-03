import * as assert from 'assert';
import * as vscode from 'vscode';

async function formatEdits(content: string): Promise<{ doc: vscode.TextDocument; edits: vscode.TextEdit[] }> {
  const doc = await vscode.workspace.openTextDocument({ language: 'rpgle', content });
  await vscode.window.showTextDocument(doc);
  const edits = await vscode.commands.executeCommand<vscode.TextEdit[]>(
    'vscode.executeFormatDocumentProvider',
    doc.uri,
    { tabSize: 2, insertSpaces: true }
  );
  return { doc, edits: edits ?? [] };
}

suite('Shift6 formatter provider', () => {
  suiteSetup(async () => {
    await vscode.extensions.getExtension('lakdogan.shift6foribmi')?.activate();
  });

  test('replaces the full document with formatted text', async () => {
    const { doc, edits } = await formatEdits('**FREE\na=1; b=2;');
    assert.strictEqual(edits.length, 1);
    const lastLine = doc.lineAt(doc.lineCount - 1);
    assert.ok(edits[0].range.isEqual(new vscode.Range(0, 0, lastLine.lineNumber, lastLine.text.length)));
    assert.strictEqual(edits[0].newText, '**free\n      a = 1;\n      b = 2;');
  });

  test('returns no edit for formatted text', async () => {
    const { edits } = await formatEdits('**free\n      a = 1;\n      b = 2;');
    assert.strictEqual(edits.length, 0);
  });
});


