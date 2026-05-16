const aiplatform = require('@google-cloud/aiplatform');

function findKey(obj, target, path = '') {
    if (!obj || typeof obj !== 'object') return;
    for (const key in obj) {
        if (key === target) {
            console.log(`Found ${target} at: ${path}${key}`);
        }
        // Avoid deep recursion or circular refs
        if (path.split('.').length < 3 && typeof obj[key] === 'object') {
            findKey(obj[key], target, `${path}${key}.`);
        }
    }
}

findKey(aiplatform, 'OperationsClient');
