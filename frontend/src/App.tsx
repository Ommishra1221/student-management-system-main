import { FormEvent, useEffect, useMemo, useState } from "react";
import axios from "axios";

type Gender = "MALE" | "FEMALE";

type Student = {
  student_id: string;
  firstname: string;
  lastname: string;
  phone: string;
  gender: Gender;
  dob: string;
  address: string;
};

type StudentForm = Omit<Student, "student_id">;

const emptyForm: StudentForm = {
  firstname: "",
  lastname: "",
  phone: "",
  gender: "MALE",
  dob: "",
  address: "",
};

const API_URL = process.env.REACT_APP_API_URL ?? "http://localhost:8080/students";

function App() {
  const [students, setStudents] = useState<Student[]>([]);
  const [form, setForm] = useState<StudentForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("Loading students...");
  const [query, setQuery] = useState("");

  const filteredStudents = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    if (!normalizedQuery) {
      return students;
    }

    return students.filter((student) =>
      [
        student.firstname,
        student.lastname,
        student.phone,
        student.gender,
        student.dob,
        student.address,
      ]
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery)
    );
  }, [query, students]);

  const totalStudents = students.length;
  const maleStudents = students.filter((student) => student.gender === "MALE").length;
  const femaleStudents = students.filter((student) => student.gender === "FEMALE").length;

  const loadStudents = async () => {
    setIsLoading(true);
    setMessage("Loading students...");

    try {
      const response = await axios.get<Student[]>(API_URL);
      setStudents(response.data);
      setMessage(response.data.length ? "Students loaded." : "No students found yet.");
    } catch {
      setMessage("Could not reach the backend. Start Spring Boot on port 8080 and refresh.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, []);

  const handleChange = (
    field: keyof StudentForm,
    value: StudentForm[keyof StudentForm]
  ) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);

    try {
      if (editingId) {
        const response = await axios.put<Student>(`${API_URL}/${editingId}`, form);
        setStudents((current) =>
          current.map((student) =>
            student.student_id === editingId ? response.data : student
          )
        );
        setMessage("Student updated.");
      } else {
        const response = await axios.post<Student>(API_URL, form);
        setStudents((current) => [response.data, ...current]);
        setMessage("Student added.");
      }

      resetForm();
    } catch {
      setMessage("Save failed. Check required fields and backend connection.");
    } finally {
      setIsSaving(false);
    }
  };

  const startEditing = (student: Student) => {
    setEditingId(student.student_id);
    setForm({
      firstname: student.firstname,
      lastname: student.lastname,
      phone: student.phone,
      gender: student.gender,
      dob: student.dob,
      address: student.address,
    });
    setMessage(`Editing ${student.firstname} ${student.lastname}.`);
  };

  const deleteStudent = async (student: Student) => {
    const confirmed = window.confirm(
      `Delete ${student.firstname} ${student.lastname}'s record?`
    );

    if (!confirmed) {
      return;
    }

    try {
      await axios.delete(`${API_URL}/${student.student_id}`);
      setStudents((current) =>
        current.filter((item) => item.student_id !== student.student_id)
      );

      if (editingId === student.student_id) {
        resetForm();
      }

      setMessage("Student deleted.");
    } catch {
      setMessage("Delete failed. Please check the backend connection.");
    }
  };

  return (
    <main className="app-shell">
      <section className="summary-band">
        <div>
          <p className="eyebrow">Student Management</p>
          <h1>Student records</h1>
        </div>
        <div className="summary-grid" aria-label="Student summary">
          <div>
            <span>{totalStudents}</span>
            <small>Total</small>
          </div>
          <div>
            <span>{maleStudents}</span>
            <small>Male</small>
          </div>
          <div>
            <span>{femaleStudents}</span>
            <small>Female</small>
          </div>
        </div>
      </section>

      <section className="workspace">
        <form className="student-form" onSubmit={handleSubmit}>
          <div className="section-title">
            <h2>{editingId ? "Edit student" : "Add student"}</h2>
            {editingId && (
              <button type="button" className="ghost-button" onClick={resetForm}>
                Cancel
              </button>
            )}
          </div>

          <div className="form-grid">
            <label>
              First name
              <input
                value={form.firstname}
                onChange={(event) => handleChange("firstname", event.target.value)}
                required
              />
            </label>
            <label>
              Last name
              <input
                value={form.lastname}
                onChange={(event) => handleChange("lastname", event.target.value)}
                required
              />
            </label>
            <label>
              Phone
              <input
                value={form.phone}
                onChange={(event) => handleChange("phone", event.target.value)}
                required
              />
            </label>
            <label>
              Date of birth
              <input
                type="date"
                value={form.dob}
                onChange={(event) => handleChange("dob", event.target.value)}
                required
              />
            </label>
            <label>
              Gender
              <select
                value={form.gender}
                onChange={(event) =>
                  handleChange("gender", event.target.value as Gender)
                }
              >
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
              </select>
            </label>
            <label className="wide-field">
              Address
              <textarea
                value={form.address}
                onChange={(event) => handleChange("address", event.target.value)}
                rows={3}
                required
              />
            </label>
          </div>

          <button className="primary-button" type="submit" disabled={isSaving}>
            {isSaving ? "Saving..." : editingId ? "Update student" : "Add student"}
          </button>
        </form>

        <section className="list-panel">
          <div className="toolbar">
            <div>
              <h2>Directory</h2>
              <p>{message}</p>
            </div>
            <button className="ghost-button" type="button" onClick={loadStudents}>
              Refresh
            </button>
          </div>

          <label className="search-field">
            Search
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Name, phone, gender, address"
            />
          </label>

          <div className="student-list">
            {isLoading ? (
              <div className="empty-state">Loading records...</div>
            ) : filteredStudents.length ? (
              filteredStudents.map((student) => (
                <article className="student-card" key={student.student_id}>
                  <div>
                    <h3>
                      {student.firstname} {student.lastname}
                    </h3>
                    <p>{student.address}</p>
                  </div>
                  <dl>
                    <div>
                      <dt>Phone</dt>
                      <dd>{student.phone}</dd>
                    </div>
                    <div>
                      <dt>Gender</dt>
                      <dd>{student.gender === "MALE" ? "Male" : "Female"}</dd>
                    </div>
                    <div>
                      <dt>DOB</dt>
                      <dd>{student.dob}</dd>
                    </div>
                  </dl>
                  <div className="card-actions">
                    <button type="button" onClick={() => startEditing(student)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="danger-button"
                      onClick={() => deleteStudent(student)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))
            ) : (
              <div className="empty-state">No matching students.</div>
            )}
          </div>
        </section>
      </section>
    </main>
  );
}

export default App;
