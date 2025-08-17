#!/usr/bin/env node

// Check if numbers in our prime seeds are actually prime
function isPrime(n) {
    if (n < 2) return false;
    if (n === 2) return true;
    if (n % 2 === 0) return false;
    
    for (let i = 3; i * i <= n; i += 2) {
        if (n % i === 0) return false;
    }
    
    return true;
}

// Check some suspicious numbers from our seeds
const suspiciousNumbers = [
    3000188, // Even number - definitely not prime
    3000221,
    9000270002009 / 11, // The large factor we found
    818206363819
];

console.log('🔍 Checking suspicious numbers in our prime seeds:');
console.log('================================================');

suspiciousNumbers.forEach(num => {
    const isActuallyPrime = isPrime(num);
    console.log(`${num.toLocaleString()}: ${isActuallyPrime ? '✅ PRIME' : '❌ NOT PRIME'}`);
    
    if (!isActuallyPrime) {
        // Find factors
        for (let i = 2; i <= Math.sqrt(num); i++) {
            if (num % i === 0) {
                console.log(`   Factors: ${i} × ${num / i}`);
                break;
            }
        }
    }
});

console.log('\n🧩 Let\'s also check what created that faulty challenge:');
// The challenge was 9000270002009, let's see what primes could create this
const challenge = 9000270002009;
console.log(`Challenge: ${challenge.toLocaleString()}`);

// Try factoring it properly
for (let i = 2; i <= Math.sqrt(challenge); i++) {
    if (challenge % i === 0) {
        const factor1 = i;
        const factor2 = challenge / i;
        console.log(`Factors: ${factor1} × ${factor2.toLocaleString()}`);
        console.log(`${factor1} is prime: ${isPrime(factor1)}`);
        console.log(`${factor2} is prime: ${isPrime(factor2)}`);
        break;
    }
}
