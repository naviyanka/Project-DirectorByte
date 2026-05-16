const admin = require('firebase-admin');
const https = require('https');

async function testREST() {
    if (!admin.apps.length) {
        admin.initializeApp();
    }
    
    const tokenObj = await admin.app().options.credential.getAccessToken();
    const accessToken = tokenObj.access_token;
    
    const opId = 'projects/directorbyte-dev/locations/us-central1/publishers/google/models/veo-3.1-generate-001/operations/5b4c31aa-1e83-428c-8730-9563a1825e18';
    
    const urls = [
        `https://us-central1-aiplatform.googleapis.com/v1beta1/${opId}`,
        `https://aiplatform.googleapis.com/v1beta1/${opId}`,
        `https://us-central1-aiplatform.googleapis.com/v1/${opId}`,
        `https://aiplatform.googleapis.com/v1/${opId}`
    ];
    
    for (const url of urls) {
        console.log(`Testing URL: ${url}`);
        await new Promise((resolve) => {
            https.get(url, {
                headers: { Authorization: `Bearer ${accessToken}` }
            }, (res) => {
                console.log(`Status: ${res.statusCode}`);
                let data = '';
                res.on('data', (chunk) => data += chunk);
                res.on('end', () => {
                    console.log(`Body: ${data.substring(0, 200)}...`);
                    console.log('---');
                    resolve();
                });
            }).on('error', (e) => {
                console.log(`Error: ${e.message}`);
                resolve();
            });
        });
    }
}

testREST();
