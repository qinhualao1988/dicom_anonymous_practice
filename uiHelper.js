// uiHelpers.js

/**
 * Display a Bootstrap alert message.
 */
export function showStatus(element, message, type = "info") {
    element.className = `alert alert-${type} mt-3`
    element.textContent = message
    element.hidden = false
}

/**
 * Clear and hide a status message.
 */
export function clearStatus(element) {
    element.textContent = ""
    element.hidden = true
}