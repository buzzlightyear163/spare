import { fail, reply, rpc } from '../lib/rpc.js';
export async function GET() {
  try { return reply({ blockhash: (await rpc<{ value: { blockhash: string } }>('getLatestBlockhash', [{ commitment: 'confirmed' }])).value.blockhash }); } catch (e) { return fail(e); }
}
