import * as dcmjs from "dcmjs"
import rules from "./dicomRules.json"

export function replaceInfo(buffer) {


    // create dicom obj
    const dicom = dcmjs.data.DicomMessage.readFile(buffer)   

    if (dicom.meta["00020010"]?.Value?.[0] ===    // check 'TransferSyntaxUID
        "1.2.840.10008.1.2.1.99"    // deflated explicit VR little endian
    ) {
        throw new Error("not supported.")
    }

    /*
     * replace sample
     * reference: https://dicom.nema.org/medical/Dicom/current/output/chtml/part06/chapter_6.html
     * find specific tag, replace value
    */
    for (let rule of rules.replace) {
        
        let tag = rule.tag

        if (!dicom.dict[tag]) {
            continue
        }

        dicom.dict[tag] = {
            vr: rule.vr,
            Value: rule.Value,
        }    

    }
    return dicom.write()
}

export function validateRequired(buffer) {

    const dicom = dcmjs.data.DicomMessage.readFile(buffer)

    for (let rule of rules.required) {
        
        let tag = rule.tag
        
        // no specific tag
        if (!dicom.dict[tag]) {
            throw new Error (`Missing required field: ${rule.keyword}`)
        }

        // with 'undefined' value
        let value = dicom.dict[tag].Value?.[0]
        if (value === undefined || 
            value === null || 
            (typeof value === "string" && value.trim() === "")) {
            throw new Error(`Required field is empty: ${rule.keyword}`)
        }
    }
}