package com.monetize.pdfgenapp.service;

import com.monetize.pdfgenapp.util.PdfDataXmlBuilder;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.fop.apps.Fop;
import org.apache.fop.apps.FopFactory;
import org.apache.fop.apps.MimeConstants;
import org.springframework.stereotype.Service;

import javax.xml.transform.Transformer;
import javax.xml.transform.TransformerFactory;
import javax.xml.transform.sax.SAXResult;
import javax.xml.transform.stream.StreamSource;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.StringReader;
import java.util.Map;

/**
 * Generates PDFs from XSL stylesheets and XML data using Apache FOP.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class PdfService {

    private static final FopFactory FOP_FACTORY;
    static {
        try {
            FOP_FACTORY = FopFactory.newInstance(new File(".").toURI());
        } catch (Exception e) {
            throw new ExceptionInInitializerError(e);
        }
    }

    /**
     * Generate PDF from XSL stylesheet string and data map.
     */
    public byte[] generate(String xslContent, Map<String, Object> data) throws Exception {
        String dataXml = new PdfDataXmlBuilder(data).build();
        log.debug("Generated data XML:\n{}", dataXml);
        return renderWithFop(xslContent, dataXml);
    }

    /**
     * Generate PDF directly from raw XSL stylesheet string and raw XML data string.
     */
    public byte[] generateFromXsl(String xslContent, String xmlContent) throws Exception {
        return renderWithFop(xslContent, xmlContent);
    }

    private byte[] renderWithFop(String xslString, String dataXml) throws Exception {
        ByteArrayOutputStream out = new ByteArrayOutputStream();

        Fop fop = FOP_FACTORY.newFop(MimeConstants.MIME_PDF,
                FOP_FACTORY.newFOUserAgent(), out);

        TransformerFactory tf = TransformerFactory.newInstance();
        Transformer transformer = tf.newTransformer(
                new StreamSource(new StringReader(xslString)));

        transformer.transform(
                new StreamSource(new StringReader(dataXml)),
                new SAXResult(fop.getDefaultHandler()));

        return out.toByteArray();
    }
}