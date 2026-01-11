export type timestamp = {
    "_seconds": number,
    "_nanoseconds": number
}

const formatFirebaseTimestamp = (timestamp: timestamp) => {
    // 1. Convert to total milliseconds
    const totalMilliseconds = timestamp._seconds * 1000 + timestamp._nanoseconds / 1000000;

    // 2. Create the Date object
    const date = new Date(totalMilliseconds);

    // 3. Define month names for 'MMM' format
    const monthNames = [
        'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
        'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
    ];

    // 4. Extract date components
    const day = String(date.getDate()).padStart(2, '0'); // Pad day with leading zero
    const month = monthNames[date.getMonth()];
    const year = date.getFullYear();

    // 5. Return the formatted string
    return `${day}-${month}-${year}`;
}

export default formatFirebaseTimestamp;

export const calculateDueDate = (loanDate: {
    "_seconds": number,
    "_nanoseconds": number
}, tenure: number, tenureType: string): string => {
    // 1. Basic input validation
    if (!loanDate || !['months', 'days'].includes(tenureType)) {
        console.error("Invalid input provided for due date calculation.");
        return 'N/A';
    }

    // 2. Convert the Firestore Timestamp-like object to a standard JavaScript Date object.
    // Timestamps are in seconds, so we multiply by 1000 to get milliseconds.
    const startTimeInMs = loanDate._seconds * 1000;
    const startDate = new Date(startTimeInMs);

    // 3. Create a mutable copy of the start date to manipulate (the due date).
    const dueDate = new Date(startDate);

    // 4. Calculate the due date based on the tenure type.
    if (tenureType === 'months') {
        // Use setMonth to add the tenure. setMonth correctly handles year rollovers (e.g., Oct + 3 months = Jan next year).
        dueDate.setMonth(startDate.getMonth() + Number(tenure));
    } else if (tenureType === 'days') {
        // Use setDate to add the tenure. setDate correctly handles month and year rollovers.
        dueDate.setDate(startDate.getDate() + Number(tenure));
    } else {
        // Should be caught by step 1, but added for robustness.
        console.error(`Unknown tenureType: ${tenureType}`);
        return 'N/A';
    }

    // 5. Format the due date using the same format as formatFirebaseTimestamp
    const monthNames = [
        'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
        'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
    ];

    const day = String(dueDate.getDate()).padStart(2, '0');
    const month = monthNames[dueDate.getMonth()];
    const year = dueDate.getFullYear();

    return `${day}-${month}-${year}`;
}


export const formatTimestampToDDMMMYYYY = (input: timestamp): string => {
    if (!input) return 'N/A';

    let date: Date;

    if (typeof input === 'string') {
        const num = Number(input);
        date = Number.isFinite(num) ? new Date(num) : new Date(input);
    } else {
        const secs = (input as any)._seconds ?? 0;
        const nanos = (input as any)._nanoseconds ?? 0;
        date = new Date(secs * 1000 + nanos / 1e6);
    }

    if (isNaN(date.getTime())) return 'N/A';

    const parts = new Intl.DateTimeFormat('en-US', { day: '2-digit', month: 'short', year: 'numeric' }).formatToParts(date);
    const day = parts.find(p => p.type === 'day')?.value ?? '';
    const month = parts.find(p => p.type === 'month')?.value ?? '';
    const year = parts.find(p => p.type === 'year')?.value ?? '';

    return `${day}-${month}-${year}`;
};