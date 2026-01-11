export const getReminderMessage = (customerName: string, outstandingAmount: number, 
    pendingInterest: number, dueDate: string, loanId: string, tenantId: string) => {
  const qs = `loanId=${loanId}&tenant=${tenantId}`;
  const hashedQS = encode(qs);
  const downloadUrl = `https://gold-loan-manager-ui.web.app/invoice-download?hash=${hashedQS}`;
  const total = Number(outstandingAmount) + Number(pendingInterest);
//   const newDate = format(parseISO(dueDate), 'dd MMMM yyyy');
  return `नमस्कार ${customerName},

आपल्या कर्जा  बाबत थोडक्यात आठवण करुन देत आहे:

कर्ज रक्कम: *₹${outstandingAmount}*
वाढलेले व्याज: *₹${pendingInterest}*
एकूण रक्कम: *₹${total}*
शेवटची तारीख: *${dueDate}*
कृपया देय तारीख पर्यंत पेमेंट पूर्ण करा.

धन्यवाद!
शिव ज्वेलर्स`;
};


// बिल डाउनलोड करण्यासाठी खालील लिंकवर क्लिक करा:
// ${downloadUrl}

 function encode(queryString: string) {
  const urlSafeHash = btoa(queryString).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return urlSafeHash;
}

function decode(hash: string) {
  const paddedHash = hash.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (hash.length % 4)) % 4);
  const decodedString = atob(paddedHash);
  return decodedString;
}