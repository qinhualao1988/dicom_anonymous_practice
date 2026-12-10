import "bootstrap/dist/css/bootstrap.min.css"
import { replaceParsedInfo, validateRequired } from "./anonymizeInfo.js"
import { logWholeDcm } from "./dicomParser.js"
import { showStatus, clearStatus } from "./uiHelper.js"

// assgin button from index.html
const fileInput = document.getElementById("dicomFile")    // file input area defined
const submitBtn = document.getElementById("submitBtn")    // file submit button
const submitStatus = document.getElementById("submitStatus")    // pre-validation status

// upload button handler
fileInput.addEventListener("change", function() {
    submitBtn.hidden = fileInput.files.length === 0    // show submit button after choose at least 1 file
    clearStatus(submitStatus)    // clear status after file is selected

})

// submit button event handler
submitBtn.addEventListener("click", function () {
    const file = fileInput.files[0]
    if (!file) {
        return
    }

    submitBtn.disabled = true    // Prevent duplicate submissions while the file is being read and parsed.
    fileInput.disabled = true

    let stage = "Parsing"

    file.arrayBuffer()
        .then(buffer => {

            /* ------------ parse dcm file ---------------- */
            const dicom = logWholeDcm(buffer)
            console.log("DICOM parsed:", dicom)    // for debuging

            /* --------- pre-validate stage --------------- */
            stage = "Pre-validation"

            validateRequired(dicom)    // validate procesure

            showStatus(
                submitStatus,
                "DICOM parsed.\nPre-validation passed.",
                "success"
            )

            console.log("Pre-validation passed.")

            /* ------------ anonymization stage--------------*/
            stage = "Anonymization"
            const output = replaceParsedInfo(dicom)

            showStatus(
                submitStatus,
                "DICOM parsed.\n" +
                "Pre-validation passed.\n" +
                "Anonymization complete.",
                "success"
            )
            
            console.log("Written DICOM bytes:", output.byteLength)

            return output    
        })
        .catch(error => {
            showStatus(
                submitStatus,
                `${stage} failed. ${error.message}`,
                "danger"
            )
        })
        .finally(() => {
            submitBtn.disabled = false    // Re-enable Submit whether processing succeeds or fails.
            fileInput.disabled = false    // Re-enable file selection after processing finishes.
        })
})


