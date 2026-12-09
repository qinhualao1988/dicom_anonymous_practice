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

// pre-validation
export function validateRequired(dicom) {

    // check meta info
    checkRequiredTags(dicom.meta, rules.requiredMeta)

    // check data set
    checkRequiredTags(dicom.dict, rules.required)

}

// helper function for pre-validation
function checkRequiredTags(elements, requiredRules) {
    for(let rule of requiredRules) {
        let tag = rule.tag

        // has no tag
        if (!elements[tag]) {
            throw new Error(`Missing required field: ${rule.keyword}`)
        }

        // has empty value
        let value = elements[tag].Value?.[0]
        if (value === undefined ||
            value === null ||
            (typeof value === "string" && value.trim() === "")
        ) {
            throw new Error(`Required field is empty: ${rule.keyword}`)
        }
    }
}