import * as dcmjs from "dcmjs"
import rules from "./dicomRules.json"

// temp port for button 'Anonymize'
export function replaceInfo(buffer) {
    const dicom = dcmjs.data.DicomMessage.readFile(buffer)
    return replaceParsedInfo(dicom)
}  

// anonymization 
export function replaceParsedInfo(dicom) {

    if (dicom.meta["00020010"]?.Value?.[0] ===    // check 'TransferSyntaxUID
        "1.2.840.10008.1.2.1.99") {    // deflated explicit VR little endian    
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
    // Check that the required tags in both sections are present and non-empty.
    checkRequiredTags(dicom.meta, rules.requiredMeta)
    checkRequiredTags(dicom.dict, rules.required)

    // File Meta and the Data Set must identify the same SOP Class.
    if (dicom.meta["00020002"].Value[0] !== dicom.dict["00080016"].Value[0]) {
        throw new Error("SOP Class UID mismatch between File Meta and Data Set.")
    }

    // Both sections must also identify the same SOP Instance.
    if (dicom.meta["00020003"].Value[0] !== dicom.dict["00080018"].Value[0]) {
        throw new Error("SOP Instance UID mismatch between File Meta and Data Set.")
    }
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