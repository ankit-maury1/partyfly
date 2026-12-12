import fs from 'fs';
import path from 'path';
import { MongoClient } from 'mongodb';
import { ensureMongoTls } from '../lib/mongodb-uri';

function loadEnvFile(filePath: string): Record<string, string> {
    const env: Record<string, string> = {};
    if (!fs.existsSync(filePath)) return env;
    
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split('\n');
    for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eqIdx = trimmed.indexOf('=');
        if (eqIdx !== -1) {
            const key = trimmed.substring(0, eqIdx).trim();
            let val = trimmed.substring(eqIdx + 1).trim();
            val = val.replace(/^['"]|['"]$/g, '');
            env[key] = val;
        }
    }
    return env;
}

async function replicate() {
    const envLocal = loadEnvFile(path.join(process.cwd(), '.env.local'));
    const envBase = loadEnvFile(path.join(process.cwd(), '.env'));

    const sourceUri = process.env.MONGODB_URI || envLocal.MONGODB_URI || envBase.MONGODB_URI;
    const targetUri = process.env.NEW_MONGODB_URI || envLocal.NEW_MONGODB_URI || envBase.NEW_MONGODB_URI;

    if (!sourceUri) {
        console.error('❌ Error: MONGODB_URI (source) is missing.');
        process.exit(1);
    }
    if (!targetUri) {
        console.error('❌ Error: NEW_MONGODB_URI (target) is missing.');
        process.exit(1);
    }

    console.log('🔄 Starting MongoDB Database Replication...');
    console.log(`📌 Source DB URI: ${sourceUri.replace(/:([^@]+)@/, ':****@')}`);
    console.log(`📌 Target DB URI: ${targetUri.replace(/:([^@]+)@/, ':****@')}`);

    const sourceClient = new MongoClient(ensureMongoTls(sourceUri));
    const targetClient = new MongoClient(ensureMongoTls(targetUri));

    try {
        await sourceClient.connect();
        console.log('✅ Connected to Source MongoDB');

        await targetClient.connect();
        console.log('✅ Connected to Target MongoDB');

        const sourceDb = sourceClient.db();
        const targetDb = targetClient.db();

        const collections = await sourceDb.listCollections().toArray();
        const userCollections = collections.filter(c => !c.name.startsWith('system.'));

        console.log(`\n📦 Found ${userCollections.length} collections in source database.`);

        const summary: Array<{ collection: string; sourceCount: number; targetCount: number; status: string }> = [];

        for (const colInfo of userCollections) {
            const colName = colInfo.name;
            console.log(`\n🚀 Processing collection: "${colName}"...`);

            const sourceCol = sourceDb.collection(colName);
            const targetCol = targetDb.collection(colName);

            // 1. Copy Indexes
            try {
                const indexes = await sourceCol.indexes();
                const validIndexes = indexes
                    .filter(idx => idx.name !== '_id_')
                    .map(idx => {
                        const copy = { ...idx };
                        delete (copy as any).v;
                        delete (copy as any).ns;
                        return copy;
                    });

                if (validIndexes.length > 0) {
                    await targetCol.createIndexes(validIndexes as any);
                    console.log(`   ├─ Synchronized ${validIndexes.length} non-default index(es).`);
                }
            } catch (err: any) {
                console.warn(`   ├─ ⚠️ Warning copying indexes for ${colName}:`, err.message);
            }

            // 2. Fetch and Bulk Upsert Documents
            const docs = await sourceCol.find({}).toArray();
            const sourceCount = docs.length;

            if (sourceCount === 0) {
                console.log(`   ├─ Collection "${colName}" is empty.`);
            } else {
                const BATCH_SIZE = 500;
                let processed = 0;

                while (processed < sourceCount) {
                    const batch = docs.slice(processed, processed + BATCH_SIZE);
                    const operations = batch.map(doc => ({
                        updateOne: {
                            filter: { _id: doc._id },
                            update: { $set: doc },
                            upsert: true
                        }
                    }));

                    await targetCol.bulkWrite(operations, { ordered: false });
                    processed += batch.length;
                }
                console.log(`   ├─ Successfully copied ${sourceCount} document(s).`);
            }

            const targetCount = await targetCol.countDocuments();
            const status = sourceCount === targetCount ? '✅ MATCH' : '⚠️ MISMATCH';

            summary.push({
                collection: colName,
                sourceCount,
                targetCount,
                status
            });
        }

        console.log('\n======================================================');
        console.log('📊 REPLICATION SUMMARY REPORT');
        console.log('======================================================');
        console.table(summary);
        console.log('======================================================\n');
        console.log('🎉 Replication completed successfully!');

    } catch (error) {
        console.error('❌ Replication failed with error:', error);
        process.exit(1);
    } finally {
        await sourceClient.close();
        await targetClient.close();
    }
}

replicate();
