import * as dcmjs from "dcmjs"
import { replaceInfo, validateRequired } from "./anonymizeInfo.js"
import { logWholeDcm } from "./dicomParser.js"

// assgin button from index.html
const fileInput = document.getElementById("dicomFile")    // file input area defined
const anonymization = document.getElementById("anonymizeBtn")    // 'anonymize' button

const submitBtn = document.getElementById("submitBtn")    // file submit button

const submitStatus = document.getElementById("submitStatus")    // pre-validation status

// upload button handler
fileInput.addEventListener("change", function() {
    submitBtn.hidden = fileInput.files.length === 0    // show submit button after choose at least 1 file
})

// submit button event handler
submitBtn.addEventListener("click", function () {
    const file = fileInput.files[0]
    if (!file) {
        return
    }

    submitBtn.disabled = true    // Prevent duplicate submissions while the file is being read and parsed.

    let stage = "Parsing"

    file.arrayBuffer()
        .then(buffer => {

            // parse dicom file
            const dicom = logWholeDcm(buffer)
            console.log("DICOM parsed:", dicom)

            stage = "Pre-validation"

            // pre-validate dicom data
            validateRequired(dicom)    // validate procesure
            console.log("Pre-validation passed.")

            // add text feedback
            submitStatus.textContent = "DICOM parsed. Pre-validation passed."
        })
        .catch(error => {
            submitStatus.textContent = `${stage} failed. ${error.message}`
        })
        .finally(() => {
            submitBtn.disabled = false    // Re-enable Submit whether processing succeeds or fails.
            fileInput.disabled = false    // Re-enable file selection after processing finishes.
        })
})

// ANONYMOUS button with event ndling
anonymization.addEventListener("click", function() {
    const file = fileInput.files[0]
    
    if (!file) {
        window.alert("use DICOM file")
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
            window.alert(`DICOM processing failed: ${error.message}`)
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

