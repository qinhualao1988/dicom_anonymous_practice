import * as dcmjs from "dcmjs"
import "bootstrap/dist/css/bootstrap.min.css"
import { replaceInfo, replaceParsedInfo, validateRequired } from "./anonymizeInfo.js"
import { logWholeDcm } from "./dicomParser.js"
import { showStatus, clearStatus } from "./uiHelper.js"

// assgin button from index.html
const fileInput = document.getElementById("dicomFile")    // file input area defined
const anonymization = document.getElementById("anonymizeBtn")    // 'anonymize' button

const submitBtn = document.getElementById("submitBtn")    // file submit button

const submitStatus = document.getElementById("submitStatus")    // pre-validation status

// upload button handler
fileInput.addEventListener("change", function() {
    submitBtn.hidden = fileInput.files.length === 0    // show submit button after choose at least 1 file
    clearStatus(submitStatus)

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

            // parse dicom file
            const dicom = logWholeDcm(buffer)
            console.log("DICOM parsed:", dicom)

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

// ANONYMOUS button with event handling
anonymization.addEventListener("click", function() {
    const file = fileInput.files[0]
    
    if (!file) {
        showStatus(
            submitStatus,
            "Please select a DICOM file.", 
            "warning"
        )
        return
    }

    file.arrayBuffer()    // use 'arrayBuffer() to put file into memory
        .then(buffer => {
            
            // validate required field
            validateRequired(buffer)

            const originName = readPatientName(buffer, "00100010")      
            const output = replaceInfo(buffer)

            console.table([
                {File: "original DICOM", PatientName: originName},
                {File: "exported DICOM", PatientName: readPatientName(output,"00100010")}
            ])

            return output
        })
        .then(output => {

            // testing results
            console.log("anonymous .dcm: ", output)   

            /*
             * Blob => Binary Large Object from 'web APIs: File APi'
             * [output] => data from anonymizeInfo()
             * type: "application/dicom" => MIME type for browser recognize
             */
            
            /* ---here start create a temp download url for the new dcm file--- */
            const blob = new Blob(
                [output], 
                {type: "application/dicom"}
            )

            const url = URL.createObjectURL(blob)    // create temp url for blob
            const link = document.createElement("a")    // 'anchor' element

            link.href = url
            link.download = "patient-name-anonymous.dcm"

            document.body.append(link)
            
            link.click()
            link.remove()
            setTimeout(
                () => URL.revokeObjectURL(url),
                1000
            )
        })
        .catch((error) => {
            showStatus(
                submitStatus,
                `DICOM processing failed: ${error.message}`,
                "danger"
            )
        }) 
})

// helper function for reading dcm info by tag
function readPatientName(buffer, tag) {
    const dicom = dcmjs.data.DicomMessage.readFile(buffer, {
        untilTag: tag,                 // stop reading at specific tag
        includeUntilTagValue: true,    // read the value of associated with the tag
    })

    /* '?.' => similar to 'safe operator' in Kotin 
     * '?.' => if no value, return 'undefined'
     */
    const value = dicom.dict[tag]?.Value

    return dcmjs.utilities.dicomJson.pnObjectToString(value) || "empty or missing"
}

