import Foundation
import NaturalLanguage
import PDFKit
import Vision
import AppKit

let bytes=FileHandle.standardInput.readDataToEndOfFile()
func read(_ cg:CGImage) throws -> String {
 let req=VNRecognizeTextRequest()
 req.recognitionLanguages=["zh-Hans","en-US"]
 req.usesLanguageCorrection=true
 req.recognitionLevel = .accurate
 try VNImageRequestHandler(cgImage:cg,options:[:]).perform([req])
 return (req.results ?? []).compactMap{$0.topCandidates(1).first?.string}.joined(separator:"\n")
}
do {
 switch CommandLine.arguments[1] {
 case "ocr":
 guard let img=NSImage(data:bytes), let cg=img.cgImage(forProposedRect:nil,context:nil,hints:nil) else { exit(1) }
 print(try read(cg))
 case "pdf":
 guard let pdf=PDFDocument(data:bytes), !pdf.isLocked, pdf.pageCount <= 16 else {exit(1)}
 for n in 0..<pdf.pageCount {
 if let p=pdf.page(at:n) {
 let s=p.string ?? ""
 if s.trimmingCharacters(in:.whitespacesAndNewlines).count>8 {print(s)}
 else if let img=p.thumbnail(of:NSSize(width:1500,height:2100),for:.mediaBox).cgImage(forProposedRect:nil,context:nil,hints:nil) { print(try read(img)) }
 }
 }
 case "semantic":
 guard let parts=try JSONSerialization.jsonObject(with:bytes) as? [String], let jd=parts.first, let m=NLEmbedding.sentenceEmbedding(for:.simplifiedChinese) else { exit(1) }
 let scores=parts.dropFirst().map{1.0-m.distance(between:String(jd.prefix(380)),and:String($0.prefix(300)),distanceType:.cosine)}
 FileHandle.standardOutput.write(try JSONSerialization.data(withJSONObject:Array(scores)))
 default:exit(1)
 }
} catch {exit(1)}
