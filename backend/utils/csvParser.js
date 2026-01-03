import fs from 'fs';
import { parse } from 'csv-parse';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * CSV dosyasını parse eder ve verileri döndürür
 * @param {string} filePath - CSV dosya yolu
 * @returns {Promise<Array>} Parse edilmiş veri array'i
 */
export async function parseCSV(filePath) {
  return new Promise((resolve, reject) => {
    const records = [];
    const fileStream = fs.createReadStream(filePath);
    
    fileStream
      .pipe(parse({
        delimiter: ';', // Semicolon delimiter
        columns: true,   // İlk satırı header olarak kullan
        skip_empty_lines: true,
        trim: true,
        relax_quotes: true,
        relax_column_count: true
      }))
      .on('data', (record) => {
        records.push(record);
      })
      .on('error', (error) => {
        reject(error);
      })
      .on('end', () => {
        resolve(records);
      });
  });
}

/**
 * CSV dosyasını streaming ile parse eder (büyük dosyalar için)
 * @param {string} filePath - CSV dosya yolu
 * @param {Function} onData - Her satır için çağrılacak callback
 * @returns {Promise<void>}
 */
export async function parseCSVStream(filePath, onData) {
  return new Promise((resolve, reject) => {
    const fileStream = fs.createReadStream(filePath);
    let isFirstRow = true;
    let headers = [];
    
    fileStream
      .pipe(parse({
        delimiter: ';',
        skip_empty_lines: true,
        trim: true,
        relax_quotes: true,
        relax_column_count: true
      }))
      .on('data', (row) => {
        if (isFirstRow) {
          headers = row;
          isFirstRow = false;
        } else {
          const record = {};
          headers.forEach((header, index) => {
            record[header] = row[index] || '';
          });
          onData(record);
        }
      })
      .on('error', (error) => {
        reject(error);
      })
      .on('end', () => {
        resolve();
      });
  });
}

/**
 * Varsayılan CSV dosyasını parse eder
 * @returns {Promise<Array>}
 */
export async function parseDefaultCSV() {
  const csvPath = path.join(__dirname, '../data/Temizlenmis.csv');
  return parseCSV(csvPath);
}




