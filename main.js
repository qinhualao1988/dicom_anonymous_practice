import * as dcmjs from "dcmjs"
import { replaceInfo, validateRequired } from "./anonymizeInfo.js"

const fileInput = document.getElementById("dicomFile")    // file input area defined
const anonymization = document.getElementById("anonymizeBtn")    // 'anonymize' button

// upload button handler
fileInput.addEventListener("change", function() {
    const file = fileInput.files[0]    // choose the first file from file list

    if (!file) {
        window.alert("use DICOM file")
        return
    }

    file.arrayBuffer()
        .then(buffer => {
            logWholeDcm("Original .dcm: ",buffer)
        })
        .catch(error => console.error("failed to read original dcm file", error))

})

// ANONYMOUS button with event handling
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
            logWholeDcm("anonymous .dcm: ", output)    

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

// helper 
function logWholeDcm(label, buffer) {
    const dicom = dcmjs.data.DicomMessage.readFile(buffer)

    console.log(label, dicom)
}