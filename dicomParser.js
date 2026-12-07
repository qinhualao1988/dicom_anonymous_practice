import * as dcmjs from "dcmjs"

// helper 
export function logWholeDcm(label, buffer) {
    const dicom = dcmjs.data.DicomMessage.readFile(buffer)

    console.log(label, dicom)    // for debugging
}