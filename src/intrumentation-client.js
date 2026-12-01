// Development only. React's dev tools can call performance.measure() with a negative time when a server
// component is interrupted (for example by notFound() or redirect()) and the browser then shows a
// "cannot have a negative time stamp" overlay. This swallows only that one message. It does nothing in production.
if (process.env.NODE_ENV === "development" && typeof performance !== "undefined") {
    const originalMeasure = performance.measure.bind(performance);
    performance.measure = (...args) => {
        try {
            return originalMeasure(...args);
        } catch (error) {
            if (error instanceof Error && error.message.includes("negative time stamp")) return undefined;
            throw error;
        }
    };
}