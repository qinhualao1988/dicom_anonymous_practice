import * as dcmjs from "dcmjs"

// helper: parsing dcm file 
export function logWholeDcm(buffer) {

    return dcmjs.data.DicomMessage.readFile(buffer)

}