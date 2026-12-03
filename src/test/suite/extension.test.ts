import * as assert from 'assert';
import * as vscode from 'vscode';

const EXTENSION_ID = 'lakdogan.shift6foribmi';

async function formatEdits(content: string): Promise<{ document: vscode.TextDocument; edits: vscode.TextEdit[] }> {
  const document = await vscode.workspace.openTextDocument({ language: 'rpgle', content });
  const edits = await vscode.commands.executeCommand<vscode.TextEdit[]>(
    'vscode.executeFormatDocumentProvider',
    document.uri,
    { tabSize: 2, insertSpaces: true }
  );
  return { document, edits: edits ?? [] };
}

// Apply edits to the document text without mutating the editor.
function applyEdits(document: vscode.TextDocument, edits: vscode.TextEdit[]): string {
  const byOffsetDescending = [...edits].sort(
    (a, b) => document.offsetAt(b.range.start) - document.offsetAt(a.range.start)
  );
  let text = document.getText();
  for (const edit of byOffsetDescending) {
    text = text.slice(0, document.offsetAt(edit.range.start)) + edit.newText + text.slice(document.offsetAt(edit.range.end));
  }
  return text.replace(/\r\n/g, '\n');
}

suite('Shift6 formatting provider', () => {
  suiteSetup(async () => {
    const extension = vscode.extensions.getExtension(EXTENSION_ID);
    assert.ok(extension, `Extension ${EXTENSION_ID} not found`);
    await extension.activate();
  });

  test('formats the document through the registered provider', async () => {
    const { document, edits } = await formatEdits('**FREE\na=1; b=2;');

    assert.strictEqual(document.languageId, 'rpgle');
    assert.strictEqual(applyEdits(document, edits), '**free\n      a = 1;\n      b = 2;');
  });

  test('returns no edit for already formatted text', async () => {
    const { document, edits } = await formatEdits('**free\n      a = 1;\n      b = 2;');

    assert.strictEqual(document.languageId, 'rpgle');
    assert.strictEqual(edits.length, 0);
  });
});
